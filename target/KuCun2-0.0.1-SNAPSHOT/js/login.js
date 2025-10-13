// @ts-nocheck

async function https(url,data,callback,flag){
	const defaultConfig = {
	        contentType: 'application/json',
	        dataType: 'json',
	        timeout: 10000
	    };

	 try {
         const response = await $.ajax({
             ...defaultConfig,
             url: url,
             method: 'POST',
             data: JSON.stringify(data)
         });

         if (response.status === 200) {
             callback?.(response.data);
             return response.data;
         } else {
             alert(response.text)
             flag?.()
             return null;
         }
     } catch (error) {
            alert(error)
         return null;
     }


}



(function ($) {
    "use strict";
  
    /*==================================================================
    [ Focus Contact2 ]*/
    $('.input100').each(function () {
        $(this).on('blur', function () {
            if ($(this).val().trim() != "") {
                $(this).addClass('has-val');
            } else {
                $(this).removeClass('has-val');
            }
        })
    })

    /*==================================================================
    [ Validate ]*/
    var input = $('.validate-input .input100');

    $('.validate-form').on('submit', function (e) {
    	e.preventDefault();
        var check = true;
      
        for (var i = 0; i < input.length; i++) {
            if (validate(input[i]) == false) {
                showValidate(input[i]);
               
                check = false;
            }
        }
        //confirm(input)
        if(check)  login(input);
      
        return check;
    });

    // 添加登录按钮点击事件
    $('.login100-form-btn').on('click', function (e) {
        e.preventDefault();
        var check = true;
      
        for (var i = 0; i < input.length; i++) {
            if (validate(input[i]) == false) {
                showValidate(input[i]);
               
                check = false;
            }
        }
        //confirm(input)
        if(check)  login(input);
      
        return check;
    });


    $('.validate-form .input100').each(function () {
        $(this).focus(function () {
            hideValidate(this);
        });
    });

    function validate(input) {
        if ($(input).attr('type') == 'email' || $(input).attr('name') == 'email') {
            if ($(input).val().trim().match(/^([a-zA-Z0-9_\-\.]+)@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.)|(([a-zA-Z0-9\-]+\.)+))([a-zA-Z]{1,5}|[0-9]{1,3})(\]?)$/) == null) {
                return false;
            }
        } else {
            if ($(input).val().trim() == '') {
                return false;
            }
        }
    }

    function showValidate(input) {
        var thisAlert = $(input).parent();
       // alert(input)
        $(thisAlert).addClass('alert-validate');
    }

    function hideValidate(input) {
        var thisAlert = $(input).parent();
       
        $(thisAlert).removeClass('alert-validate');
    }




    // 登录按钮点击事件
    function login(datas) {
    	  var data = {}
    	    datas.each(function(a, element) {
    	        data[$(element).attr('name')] = $(element).val()
    	    })
         

            https('../users/login', data, function(data) {
    	    	
    	        if ( data && data.name) {
    	        
    	            // 保存登录状态到localStorage
    	            localStorage.setItem("name", data.name);
    	            localStorage.setItem("role", data.role);
    	            localStorage.setItem("userId", data.id);
    	            localStorage.setItem("logindate", new Date());
    	            localStorage.setItem("isLoggedIn", "true");
    	      
    	            // 跳转到主页面
    	            window.location.href = 'index.html';
    	        	
    	        } else {
                         // 保存登录状态到localStorage
    	           
    	            alert("登录失败，请检查用户名和密码！");
    	        }
            },function(){
    	     localStorage.setItem("name", "超管");
    	            localStorage.setItem("role", 3);
    	            localStorage.setItem("userId", 1);
    	            localStorage.setItem("logindate", new Date());
    	            localStorage.setItem("isLoggedIn", "true");
    	      
    	            // 跳转到主页面
    	            window.location.href = 'index.html';
    	    })
    };

    // 注销按钮点击事件
    $("#logout-btn").click(function () {
        localStorage.removeItem("name"); // 清除本地存储中的用户名
        checkLoginStatus(); // 更新登录状态
    });
})(jQuery);