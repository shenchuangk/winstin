




let table_id = "#DataTable";
let codeExcel;
export function InsertLine(headers) {

	  let css={"float": "left","width": "70%","outline-style": "double","outline-width": "1px"}
	    let $tr = $("<tr></tr>");
      console.log(headers) 
	  headers.forEach(key => {
        	
        if(key=="pass")return;
        	
       let $td=$("<td></td>")
       
       let $div=$("<div></div>")
    	$div.attr("name",key)
    	$div.css(css)
  
        $tr.append($td.append($div));
       console.log(key) 
       
        });
        let $td=$("<td></td>")//`<td><button class="btn btn-success btn-sm" onclick="InsertLine(this)">添加</button></td>`;
        let $button=$("<button></button>")
        $button.addClass("btn btn-success btn-sm").click(function() {Insertrow(this)}).text("修改")
         let $button2=$("<button></button>")
        $button2.addClass("btn btn-danger btn-sm").click(function(){Insertrow(this)}).text("删除")
        $tr.append($td.append($button).append($button2))
     
        $(table_id+" tbody").append($tr);
    
	
	
	
}

export function linebody(count) {
	
	
	
	
	
	
	
	
	
	let body = "<tr><td style='float: left;width: 70%'></td>";
	for(let i = 1; i < count; i++) {
		body += "<td><div contenteditable='true'></div></td>";
	}
	body += `<td>
		    <button class="btn btn-success btn-sm" onclick="Insertrow(this)">更改</button>
		    <button class="btn btn-danger btn-sm" onclick="DeleteLine(this)">删除</button>
        </td>`;
	body += "</tr>";
	return body;
}

export function DeleteLine(obj) {
	$(obj).parent().parent().remove();

}

export function Deleterow(obj) {
	let ti = $(obj).parent().prevAll().length;
	for(let i = 0; i < $(table_id).find("tr").length; i++) {
		$(table_id).find("tr").eq(i).find("td").eq(ti).remove();
	}
}

export function Insertrow(obj) {
	
	if($(obj).text()=="修改"){
		$(obj).text("确定")
		
		$(obj).parent().parent().find('td').find("div").each(function(e){
			let s=$(e).attr("name");
			if(s!="id"&&s!="andy")$(e).attr({contenteditable:true})
		})
	}else{
		
		$(obj).text("修改")
		$(obj).parent().parent().find('td').find("div").attr({contenteditable:false})
		
	}
}
		
		
		

/*创建*/
function addtable() {
	if($("#DataTable").length>0){
		alert("已经创建表格了，如果想删除，请按F5");
		return
	}
	let row = $("#row").val();
	let col = $("#col").val();
	let sclass;
	switch(+$("#select").val()) {
		case 0:
			sclass = "table";
			break;
		case 1:
			sclass = "table table-striped";
			break;
		case 2:
			sclass = "table table-bordered";
			break;
		case 3:
			sclass = "table table-hover";
			break;
		case 4:
			sclass = "table table-condensed";
			break;
	}
	let body = `<table id='DataTable' class='text-center ${sclass}'><tr>`;
	for(let i = 0; i <= col; i++) {
		if(i == 0) {
			body += "<td><div>序号</div></td>"
		} else {
			body += `<td><div contenteditable='true' style='float: left;width: 70%'>请输入标题</div>
            <span class="glyphicon glyphicon-remove-sign" style="color: #999;font-size: 16px;" onclick="Deleterow(this)" aria-hidden="true"></span>`;

		}
	}
	body += "</tr>"
	for(let i = 1; i <= row; i++) {
		body += "<tr>";
		for(let j = 0; j <= col; j++) {
			if(j == 0) {
				body += "<td><div style='text-align: center;height: 100%'>" + i + "#</div></td>";
			} else {
				body += "<td><div contenteditable='true' style='text-align: center;height: 100%'></div></td>";
			}
		}
		body += "</tr>";
	}
	body += "</table>";
	$("#TableView").append(body);
	addRight("#DataTable");
}

export function addtable2(data){
	
			const  c={id:" 序号 ",
				name:"名字",
				andy:"账号",
				role:"权限"
				}

	      
	        let $table = $("<table></table>");
	        let $thead = $("<thead></thead>");
	        let $tbody = $("<tbody></tbody>");
	        $table.attr("id","DataTable").addClass('text-center table table-hover')
	        let css={"float": "left","width": "70%","outline-style": "double","outline-width": "1px"}
	        // 添加表头
	        let headers = Object.keys(data[0]);
	        let $trHeader = $("<tr></tr>");
	        
	        headers.forEach(header => {
	        	if(header=="pass")return;
	        	let $th=$("<th></th>")
	        	let $div=$("<div></div>")
	        	$div.css(css)
	        	$div.text(c[header])
	            $trHeader.append($th.append($div));
	        });
	        let $th=$("<th></th>")//`<td><button class="btn btn-success btn-sm" onclick="InsertLine(this)">添加</button></td>`;
	        let $button=$("<button></button>")
	        $button.addClass("btn btn-success btn-sm").click(function() {InsertLine(headers)}).text("添加")
	        $trHeader.append($th.append($button))
	        $thead.append($trHeader);

	        // 添加数据行
	        data.forEach(row => {
	            let $tr = $("<tr></tr>");
	            headers.forEach(key => {
	            	
	            	if(key=="pass")return;
	            	
	           let $td=$("<td></td>")
	           
	           let $div=$("<div></div>")
	        	$div.attr("name",key)
	        	$div.css(css)
	        	$div.text(row[key])
	            $tr.append($td.append($div));
	           
	           
	            });
	            let $td=$("<td></td>")//`<td><button class="btn btn-success btn-sm" onclick="InsertLine(this)">添加</button></td>`;
		        let $button=$("<button></button>")
		        $button.addClass("btn btn-success btn-sm").click(function() {Insertrow(this)}).text("修改")
		         let $button2=$("<button></button>")
		        $button2.addClass("btn btn-danger btn-sm").click(function(){Insertrow(this)}).text("删除")
		        $tr.append($td.append($button).append($button2))
		     
	            $tbody.append($tr);
	        });
	        // 拼接表格
	        $table.append($thead).append($tbody);

	        // 将表格插入到页面中
	        $("#TableView").append($table);
	       // addRight("#DataTable");
	
}

export function addRight(id) {
	for(let i = 0; i < $(id).find("tr").length; i++) {
		if(i == 0) {
			let td = `<td><button class="btn btn-success btn-sm" onclick="InsertLine(this)">添加</button></td>`;
			$(id).find("tr").eq(i).append(td);
		} else {
			let td = `<td>
				    <button class="btn btn-success btn-sm" onclick="Insertrow(this)">更改</button>
				    <button class="btn btn-danger btn-sm" onclick="DeleteLine(this)">删除</button>
		        </td>`;
			$(id).find("tr").eq(i).append(td);
		}
	}
}
export function createHTML(){
	let $cloneNode = $('#TableView').clone();
	$.each($cloneNode.find("td"), function(i,item){
		let text = $(item).find("div").text();
		$(item).html(text);
	});
	$cloneNode.find("span").remove();//删除图标
	$cloneNode.find("tr td:last-child").remove();//删除最后一个td，因为最后一个td是按钮
	let code = $cloneNode.html();
	code = code.replace(new RegExp("<","g"),"&lt;");
	code = code.replace(new RegExp(">","g"),"&gt;");
	$("#HTMLtext").html("");
	$("#HTMLtext").append(`<pre>${code}</pre>`);
	$('#myTableHTML').modal('show');
}
export function createService(){
	var data=[]

	console.log("tijiao")
	$(table_id).find("tr").each(function() {
		//data.add
		var d={}
		console.log($(this).text())
		$(this).find("td").each(function(){
			if($(this).attr("name")!=null)
			d[$(this).attr("name")]=$(this).text()
		
			
		})
		data.push(d)
		console.log(data)
	
	});
	
	https("/users/guanli/update",data,function(e){
				switch (e) {
				case 0:
					alert("提交成功，数据已更新！！！")
				window.location.reload(true)
					break;
				case 1:
					alert("权限不足！！！")
				window.location.reload(true)
					break;
				default:
					break;
				}
	})
	
	
}

export function createExcel(){
	let $cloneNode = $('#TableView').clone();
	$.each($cloneNode.find("td"), function(i,item){
		let text = $(item).find("div").text();
		$(item).html(text);
	});
	$cloneNode.find("span").remove();//删除图标
	$cloneNode.find("tr td:last-child").remove();//删除最后一个td，因为最后一个td是按钮
	codeExcel = $cloneNode.html();
    var blob = new Blob([codeExcel], {
        type: "text/plain;charset=utf-8"
    });
    saveAs(blob,  "table.xls");
}
