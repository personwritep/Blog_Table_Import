// ==UserScript==
// @name        Blog Table ⭐ Import
// @namespace        http://tampermonkey.net/
// @version        1.3
// @description        CSV・TSVファイルのデータを表に展開する　「Ctrl+F3」
// @author        Ameba Blog User
// @match        https://blog.ameba.jp/ucs/entry/srventryinsertinput.do*
// @match        https://blog.ameba.jp/ucs/entry/srventryupdateinput.do*
// @icon        https://www.google.com/s2/favicons?sz=64&domain=ameblo.jp
// @grant        none
// @updateURL        https://github.com/personwritep/Blog_Table_Import/raw/main/Blog_Table_Import.user.js
// @downloadURL        https://github.com/personwritep/Blog_Table_Import/raw/main/Blog_Table_Import.user.js
// ==/UserScript==


let listen=Symbol();
let listenI=Symbol();
let listenE=Symbol();


let retry=0;
let interval=setInterval(wait_target, 100);
function wait_target(){
    retry++;
    if(retry>10){ // リトライ制限 10回 1sec
        clearInterval(interval); }
    let target=document.getElementById('cke_1_contents'); // 監視 target
    if(target){
        clearInterval(interval);
        main(); }}



function main(){
    let task=0; // 起動1・更新3・終了0
    let mode=0; // CSV 0・ TSV 1

    let target=document.getElementById('cke_1_contents'); // 監視 target
    let monitor=new MutationObserver( catch_key );
    monitor.observe(target, {childList: true, attributes: true}); // ショートカット待受け開始

    catch_key();

    function catch_key(){
        if(!document[listen]){
            document.addEventListener('keydown', check_key);
            document[listen]=true; }

        if(document.querySelector('.cke_wysiwyg_frame') !=null){ //「通常表示」から実行開始
            let editor_iframe=document.querySelector('.cke_wysiwyg_frame');
            let iframe_doc=editor_iframe.contentWindow.document;

            if(!iframe_doc[listen]){
                iframe_doc.addEventListener('keydown', check_key);
                iframe_doc[listen]=true; }}


        function check_key(event){
            if(event.keyCode==13){ // Enterで選択行が改行されるのを防ぐ
                let editor_iframe=document.querySelector('.cke_wysiwyg_frame');
                if(editor_iframe){
                    let iframe_doc=editor_iframe.contentWindow.document;
                    if(iframe_doc){
                        let node=iframe_doc.getSelection()?.anchorNode;
                        if(!(node?.nodeType===Node.TEXT_NODE? node.parentElement : node)
                           ?.closest ?.('table')){
                            remove_mark();
                            node=iframe_doc.body.lastElementChild; }}}}

            let gate=-1;
            if(event.ctrlKey==true){
                if(event.keyCode==114 && !event.repeat){ //「Ctrl+F3」パネル表示
                    event.preventDefault(); gate=1; }
                if(gate==1){
                    event.stopImmediatePropagation();
                    do_task(); }}}

        function do_task(){
            if(task==0){
                task=1;
                table_panel();
                show_first(1); }
            else{
                task=0;
                remove_t_panel();
                remove_mark(); }}

        enhanced();
        before_end();

    } // catch_key()



    function table_panel(){
        let panel=
            '<div id="csv_panel">'+
            '<span class="csv_button1 csv_sw">ファイルを読込む</span>'+
            '<input class="file_data_input" type="file">'+
            '<span class="csv_label">データ形式</span>'+
            '<input type="text" class="csv_button0 csv_sw" value="　">'+
            '<span class="csv_label">データの構成</span>'+
            '<div class="csv_wnc"><input id="csv_col" type="number" min="1"></div>'+
            '<div class="csv_wnr"><input id="csv_row" type="number" min="1"></div>'+
            '　➡　'+
            '<span class="csv_button2 csv_sw">データを表に展開する</span>'+
            '<span class="csv_help">？</span>'+

            '<div id="csv_panel0" class="sub_panel">'+
            '<div class="announce">'+
            '<b>◀Import▶</b>'+
            '「table表」を作成する場所を<b>「Ctrl+左Click」</b>で指定してください</div>'+
            '<span class="csv_help">？</span>'+
            '</div>'+

            '<div id="csv_panel1" class="sub_panel">'+
            '<div class="repair_panel">'+
            '「Alt+Click」でセルを指定 ➔　'+
            '指定セルの 前に<button class="add_cell_b act_sw">セル追加</button>　'+
            '指定セルの 後に<button class="add_cell_a act_sw">セル追加</button>　'+
            '指定セルを<button class="del_cell act_sw">セル削除</button></div>'+
            '<span class="csv_help">？</span>'+
            '</div>'+

            '<div id="csv_panel2" class="sub_panel">'+
            '<div class="repair_panel">'+
            '「Alt+Click」でセルを指定 ➔　'+
            '指定セルの<button class="add_row_u act_sw">上行を追加</button>　'+
            '指定セルの<button class="add_row_l act_sw">下行を追加</button>　'+
            '指定セルの行を<button class="del_row act_sw">行削除</button></div>'+
            '<span class="csv_help">？</span>'+
            '</div>'+

            '<style>'+
            '#csv_panel { position: fixed; top: 15px; left: calc(50% - 490px); width: 954px; '+
            'height: 27px; font-size: 14px; padding: 6px 12px; overflow: hidden; '+
            'border: 1px solid #ccc; border-radius: 4px; background: #eff5f6; z-index: 10; }'+
            '#csv_panel * { user-select: none; }'+
            '#csv_panel .csv_sw { position: relative; margin: 0 10px 0 5px; padding: 3px 10px 1px; '+
            'top: 0; box-sizing: border-box; border: thin solid #aaa; background: #fff; }'+
            '#csv_panel .csv_sw.csv_button0 { width: 38px; padding: 3px 3px 1px; }'+
            '#csv_panel .csv_sw.csv_button1 { margin: 0 15px 0 10px; }'+
            '#csv_panel .file_data_input { display: none; }'+
            '#csv_panel input { position: relative; margin-right: 0; padding: 2px 2px 0 0; '+
            'height: 27px; box-sizing: border-box; border: thin solid #aaa; }'+

            '.csv_wnc, .csv_wnr { position: relative; display: inline-block; margin: 0 5px; }'+
            '.csv_wnc::after { content: "列"; }'+
            '.csv_wnr::after { content: "行"; }'+
            '.csv_wnc::after, .csv_wnr::after { position: absolute; top: 2px; right: 2px; '+
            'padding: 3px 0 0; width: 17px; background: #fff; }'+
            '#csv_col, #csv_row { width: 50px; text-align: center; }'+

            '.sub_panel { position: absolute; top: 0; left: 0; color: #fff; width: 100%; '+
            'background: #2196f3; padding: 10px 0; font-size: 16px; text-align: center; }'+
            '.csv_help { position: absolute; top: 11px; right: 25px; padding: 3px 1px 0; '+
            'font: bold 18px/16px Meiryo; border: 1px solid #2196f3; border-radius: 30px; '+
            'color: #2196f3; background: #fff; cursor: pointer; }'+
            '.announce { text-align: left; margin-left: 20px; }'+
            '.repair_panel { font: 16px/18px Meiryo; text-align: left; margin: -4px 0 0 30px; }'+
            '.act_sw { font-weight: bold; color: #2196f3; background: #fff; '+
            'padding: 5px 6px 2px; margin: 0 6px; border: 1px solid #fff; border-radius: 4px; }'+
            '</style>'+
            '</div>';

        if(!document.querySelector('#csv_panel')){
            document.body.insertAdjacentHTML('beforeend', panel); }

    } // table_panel()



    function enhanced(){
        if(document.querySelector('.cke_wysiwyg_frame') !=null){ //「通常表示」から実行開始
            remove_mark; // Html編集後のリセット
            let editor_iframe=document.querySelector('.cke_wysiwyg_frame');
            let iframe_doc=editor_iframe.contentWindow.document;
            if(iframe_doc){
                let style_csv_if=
                    '<style id="style_csv_if">'+
                    '.csv_active { box-shadow: #fff -4px 0px, #2196f3 -8px 0px !important; }'+
                    '.csv_active_r { box-shadow: inset 0 0 100px #ff000060; }'+
                    '</style>';

                if(!iframe_doc.head.querySelector('#style_csv_if')){
                    iframe_doc.head.insertAdjacentHTML('beforeend', style_csv_if); }

                let editor=iframe_doc.querySelector('.cke_editable');
                if(editor){
                    if(!editor[listenI]){
                        editor.addEventListener('click', selector);
                        editor[listenI]=true; }}


                function selector(event){
                    if(task==1 || task==2 || task==3){
                        event.stopImmediatePropagation();
                        if(event.ctrlKey){ //「Ctrl+Click」
                            remove_mark();
                            let elm=iframe_doc.elementFromPoint(event.clientX, event.clientY);

                            if(elm && elm!==iframe_doc.body && iframe_doc.body.contains(elm)){
                                if(elm.tagName=='P' || elm.tagName=='DIV'){
                                    elm.classList.add('csv_active');
                                    task=2;
                                    show_first(0);
                                    edit_table(task, elm); } //「表作成」
                                else{
                                    task=1;
                                    edit_table(task, 0); }} // 操作のリセット

                            else{ // 記入行が無い範囲をクリックした場合 本文末尾に空白行を生成
                                let elm=null;
                                let last_p=iframe_doc.querySelector('body.cke_editable > p:last-of-type');
                                if(last_p && last_p.childNodes.length===1 &&
                                   last_p.firstChild.nodeName ==="BR"){
                                    elm=last_p;
                                    elm.classList.add('csv_active'); }
                                else{
                                    let line='<p class="csv_active"><br></p>';
                                    iframe_doc.body.insertAdjacentHTML('beforeend', line);
                                    elm=iframe_doc.querySelector('.csv_active'); }

                                task=2;
                                show_first(0);
                                edit_table(task, elm); } //「表作成」

                        } // if(event.ctrlKey)


                        if(event.altKey){ //「Alt」
                            remove_mark();

                            let elm=iframe_doc.elementFromPoint(event.clientX, event.clientY);

                            if(event.ctrlKey){ //「Ctrl+Alt+Click」
                                show_first(3);
                                if(elm && elm.closest('td')){
                                    let td=elm.closest('td');
                                    task=3;
                                    cell_repair_row(td); }}
                            else{ //「Alt+Click」
                                show_first(2);
                                if(elm && elm.closest('td')){
                                    let td=elm.closest('td');
                                    task=3;
                                    cell_repair_col(td);
                                }}}

                    } // if(task==1 || task==2 || task==3)
                } // selector()
            }}

    } // enhanced()



    function edit_table(task, elm){
        let result; // 最終的な二次元配列

        let editor_iframe=document.querySelector('.cke_wysiwyg_frame');
        let iframe_doc=editor_iframe.contentWindow.document;
        let csv_col=document.querySelector('#csv_col');
        let csv_row=document.querySelector('#csv_row');
        let csv_button0=document.querySelector('.csv_button0');
        let csv_button2=document.querySelector('.csv_button2');


        if(task==1){
            csv_button0.value='';
            csv_col.value='';
            csv_row.value='';
            csv_button2.onclick=function(event){
                event.preventDefault(); }}

        if(task==2){
            csv_reader();

            csv_button2.onclick=function(event){
                event.preventDefault();
                if(result){
                    createTable(result, elm); }
                else{
                    alert("データファイルを読み込んでください"); }}}



        function csv_reader(){
            let csv_button1=document.querySelector('.csv_button1');
            let file_data_input=document.querySelector('.file_data_input');
            disp_result(result);

            csv_button1.onclick=function(){
                file_data_input.click(); }

            file_data_input.onclick=(event)=>{
                event.target.value=''; } // 同ファイルを2回以上読める様にする

            file_data_input.onchange=()=>{
                if(!(file_data_input.value)){ return; } // ファイルが選択されない場合
                let file_list=file_data_input.files;
                if(!file_list){ return; }// ファイルリストが選択されない場合
                let file=file_list[0];
                if(!file){ return; }// ファイルが無い場合
                else{
                    if(!file.name.endsWith('.csv') && !file.name.endsWith('.tsv')){
                        alert("「CSV形式」「TSV形式」のファイルのみに対応します");
                        return; }
                    else{
                        if(file.name.endsWith('.csv')){
                            mode=0;
                            csv_button0.value='CSV'; }
                        else if(file.name.endsWith('.tsv')){
                            mode=1;
                            csv_button0.value='TSV'; }

                        let file_reader=new FileReader();
                        file_reader.readAsArrayBuffer(file);

                        file_reader.onload=function(){
                            let file_data=file_reader.result;

                            try{ // UTF-8として厳密にデコードを試す
                                let decoder=new TextDecoder('utf-8', { fatal: true });
                                file_data=decoder.decode(file_data); }
                            catch(e){ // エラーが発生した場合はShift_JISとみなす
                                let decoder=new TextDecoder('shift_jis');
                                file_data=decoder.decode(file_data); }

                            convert_array(file_data);
                            disp_result(result); }}} // CSV・TSVデータを読込み

            } // file_data_input.onchange



            function convert_array(str){
                result=[];
                let tmp=str.split(/\r?\n/).filter(line => line.trim()!=="");

                if(mode==0){
                    let header=tmp[0].split(',');
                    let first_row=tmp[1].split(',');

                    if(header.length<first_row.length){
                        while(header.length<first_row.length){
                            header.push(""); }}
                    if(header.length>first_row.length){
                        while(header.length>first_row.length){
                            header.pop; }}
                    result[0]=header;

                    for(let i=1; i<tmp.length;++i){ // 行からカンマ区切りの文字列から配列を生成
                        result[i]=tmp[i].split(','); }} // mode==0

                else if(mode==1){
                    let header=tmp[0].split('\t');
                    let first_row=tmp[1].split('\t');

                    if(header.length<first_row.length){
                        while(header.length<first_row.length){
                            header.push(""); }}
                    if(header.length>first_row.length){
                        while(header.length>first_row.length){
                            header.pop; }}
                    result[0]=header;

                    for(let i=1; i<tmp.length;++i){ // 行からタブ区切りの文字列から配列を生成
                        result[i]=tmp[i].split('\t'); }} // mode==1

            } // convert_array()



            function disp_result(result){
                if(result){
                    csv_row.value=result.length;
                    csv_col.value=result[0].length; }
                else{
                    csv_row.value='';
                    csv_col.value='';
                    csv_button0.value=''; }}

        } // csv_reader()



        function createTable(result, elm){
            let n_table=iframe_doc.createElement("table");
            let rows=[];
            for(let i=0; i<result.length; i++){
                rows.push(n_table.insertRow(-1)); // 行の追加
                for(let j=0; j<result[0].length; j++){
                    let cell=rows[i].insertCell(-1);
                    cell.textContent=result[i][j]; }} // データの書込み

            let th_tr=n_table.createTHead().insertRow();
            for(let j=0; j<result[0].length; j++){
                let add_td=iframe_doc.createElement('td');
                th_tr.appendChild(add_td); } // Headerの追加

            let table_id=new_table_id();
            n_table.setAttribute('id', table_id);

            let scroll_container=iframe_doc.createElement('div');
            scroll_container.setAttribute('style', 'overflow-x: auto');

            elm.parentNode.insertBefore(scroll_container, elm);
            scroll_container.appendChild(n_table);

            let cn_table=iframe_doc.querySelector('#'+ table_id);
            let t_style='<style class="'+ table_id +'">'+ set_css(table_id, 'max-content') +'</style>';
            if(!iframe_doc.querySelector('.'+table_id)){
                cn_table.insertAdjacentHTML('beforeBegin', t_style); }


            let t_width; // 生成したtable幅の指定値
            let t_width_g=getComputedStyle(cn_table).width; //「width: max-content」の実測値
            if(t_width_g){
                t_width=Math.ceil((t_width_g.replace('px', ''))); // 切り上げ
                if(t_width>20000){
                    t_width=20000; }}
            else{
                t_width=580; }

            let cn_style=iframe_doc.querySelector('style.'+ table_id);
            if(cn_style){
                cn_style.textContent=set_css(table_id, t_width+'px'); }


            remove_mark(); // 選択表示を整形
            show_first(1);
            cn_table.parentNode.classList.add('csv_active');

        } // createTable()

    } // edit_table()



    function set_css(t_id, t_width_str){
        let css=
            '#'+ t_id +' { '+
            'width: '+ t_width_str +'; '+
            'margin: 0 auto; '+
            'table-layout: auto; '+
            'border-collapse: collapse; '+
            'border-spacing: 0px; '+
            'border: 0px solid #aaa; '+
            'font: 16px Meiryo; '+
            'word-break: break-all; } '+
            '#'+ t_id +' tbody { background-color: #ffffff; } '+
            '#'+ t_id +' tr:first-child { background-color: #ffffff; } '+
            '#'+ t_id +' tr:not(:first-child) td:first-child { background-color: #ffffff; } '+
            '#'+ t_id +' td { border: 1px solid #aaa; padding: 0.2em 0.6em 0; height: 1.5em; } '+
            '#'+ t_id +' thead tr:first-child { background: none; line-height: 0; } '+
            '#'+ t_id +' thead td { padding-top: 0; height: 0; border: none; } '+
            '#'+ t_id +' .jh { display: none; }';

        return css; }



    function new_table_id(){ // 複数tableを生成時に異なるidを付ける
        if(document.querySelector('.cke_wysiwyg_frame') !=null){
            let editor_iframe=document.querySelector('.cke_wysiwyg_frame');
            let iframe_doc=editor_iframe.contentWindow.document;
            for(let k=0; k<100; k++){
                let table_id='ambt'+k;
                if(iframe_doc.getElementById(table_id)==null){
                    return table_id; }}}}



    function remove_t_panel(){
        document.querySelector('#csv_panel').remove(); }



    function remove_mark(){
        if(document.querySelector('.cke_wysiwyg_frame') !=null){ //「通常表示」から実行開始
            let editor_iframe=document.querySelector('.cke_wysiwyg_frame');
            let iframe_doc=editor_iframe.contentWindow.document;

            let item=iframe_doc.querySelectorAll('.csv_active');
            for(let k=0; k<item.length; k++){
                item[k].classList.remove('csv_active');
                if(item[k].classList.length===0){
                    item[k].removeAttribute('class'); }}

            let item_r=iframe_doc.querySelectorAll('.csv_active_r');
            for(let k=0; k<item_r.length; k++){
                item_r[k].classList.remove('csv_active_r');
                if(item_r[k].classList.length===0){
                    item_r[k].removeAttribute('class'); }}}}



    function show_first(n){
        let panel0=document.querySelector('#csv_panel0');
        let panel1=document.querySelector('#csv_panel1');
        let panel2=document.querySelector('#csv_panel2');
        if(panel0 && panel1 && panel2){
            if(n==0){
                panel0.style.display='none';
                panel1.style.display='none';
                panel2.style.display='none'; }
            else if(n==1){
                panel0.style.display='block';
                panel1.style.display='none';
                panel2.style.display='none'; }
            else if(n==2){
                panel0.style.display='none';
                panel1.style.display='block';
                panel2.style.display='none'; }
            else if(n==3){
                panel0.style.display='none';
                panel1.style.display='none';
                panel2.style.display='block'; }}

        let csv_help=document.querySelectorAll('.csv_help');
        if(csv_help.length>0){
            csv_help.forEach(button=>{
                button.onclick=function(){
                    let url='https://ameblo.jp/personwritep/entry-12842673232.html';
                    window.open(url, target="_blank"); }}); }

    } // show_first()



    function cell_repair_col(td){
        if(task==3){
            let table=td.closest('table');
            if(table){
                td.classList.add('csv_active_r');

                let add_cell_b=document.querySelector('.add_cell_b');
                if(add_cell_b){
                    add_cell_b.onclick=()=>{
                        table_style_fix(table);
                        let add_elm='<td></td>';
                        td.insertAdjacentHTML('beforebegin', add_elm);
                        fill_cells(table); }}


                let add_cell_a=document.querySelector('.add_cell_a');
                if(add_cell_a){
                    add_cell_a.onclick=()=>{
                        table_style_fix(table);
                        let add_elm='<td></td>';
                        td.insertAdjacentHTML('afterend', add_elm);
                        fill_cells(table); }}


                let del_cell=document.querySelector('.del_cell');
                if(del_cell){
                    table_style_fix(table);
                    del_cell.onclick=()=>{
                        td.remove();
                        fill_cells(table); }}


                function table_style_fix(table){
                    table.style.width='max-content'; }


                function fill_cells(table){
                    let rows=Array.from(table.rows);
                    if(rows.length===0) return;

                    let maxCols=Math.max(...rows.map(row=>row.cells.length));

                    for(let row of rows){
                        let isThead=row.parentElement?.tagName==='THEAD';
                        while(row.cells.length<maxCols){
                            let td=document.createElement('td');
                            if(isThead){
                                td.innerHTML='<br>'; }
                            row.appendChild(td); }}

                    while(rows[0].cells.length>0 &&
                          rows.every(row=>row.cells[row.cells.length - 1].textContent.trim()==='')){
                        for(let row of rows){
                            row.deleteCell(-1); }} // -1 指定で末尾セルを削除

                } // fill_cells

            }}} // cell_repair_col()



    function cell_repair_row(td){
        if(task==3){
            let table=td.closest('table');
            if(table){
                td.classList.add('csv_active_r');


                let add_row_u=document.querySelector('.add_row_u');
                if(add_row_u){
                    table_style_fix(table);
                    add_row_u.onclick=()=>{
                        let reffer_tr=td.closest('tr');
                        let clone_tr=reffer_tr.cloneNode(true);
                        let allTd_c=clone_tr.querySelectorAll('td');

                        for(let k=0; k<allTd_c.length; k++){
                            allTd_c[k].textContent='';
                            if(allTd_c[k].classList.contains('csv_active_r')){
                                allTd_c[k].classList.remove('csv_active_r');
                                if(allTd_c[k].classList.length===0){
                                    allTd_c[k].removeAttribute('class'); }}}

                        reffer_tr.before(clone_tr); }}


                let add_row_l=document.querySelector('.add_row_l');
                if(add_row_l){
                    table_style_fix(table);
                    add_row_l.onclick=()=>{
                        let reffer_tr=td.closest('tr');
                        let clone_tr=reffer_tr.cloneNode(true);
                        let allTd_c=clone_tr.querySelectorAll('td');

                        for(let k=0; k<allTd_c.length; k++){
                            allTd_c[k].textContent='';
                            if(allTd_c[k].classList.contains('csv_active_r')){
                                allTd_c[k].classList.remove('csv_active_r');
                                if(allTd_c[k].classList.length===0){
                                    allTd_c[k].removeAttribute('class'); }}}

                        reffer_tr.after(clone_tr); }}


                let del_row=document.querySelector('.del_row');
                if(del_row){
                    table_style_fix(table);
                    del_row.onclick=()=>{
                        let reffer_tr=td.closest('tr');
                        reffer_tr.remove(); }}


                function table_style_fix(table){
                    table.style.width='max-content'; }

            }}} // cell_repair_row()



    function before_end(){
        let submitButton=document.querySelectorAll('.js-submitButton');
        if(!submitButton[0][listenE]){
            submitButton[0].addEventListener('mousedown', all_clear, false);
            submitButton[0][listenE]=true; }
        if(!submitButton[1][listenE]){
            submitButton[1].addEventListener('mousedown', all_clear, false);
            submitButton[1][listenE]=true; }

        function all_clear(){
            let editor_iframe=document.querySelector('.cke_wysiwyg_frame');
            if(!editor_iframe){ //「HTML表示」編集画面の場合
                alert("⛔　Blog Table が処理を終了していません\n\n"+
                      "　　 通常表示画面に戻り 編集を終了してください");
                event.stopImmediatePropagation();
                event.preventDefault(); }
            if(editor_iframe){ //「通常表示」編集画面の場合
                remove_mark(); } // table編集のマークを削除
        }} // before_end(

} // main()
