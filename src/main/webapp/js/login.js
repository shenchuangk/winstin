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
    function login() {
        // 获取表单数据，注意字段名与后端对应
        const andy = $('input[name="andy"]').val();
        const pass = $('input[name="pass"]').val();
        
        if (!andy || !pass) {
            showValidate($('input[name="andy"]'));
            showValidate($('input[name="pass"]'));
            return;
        }
        
        // 显示加载状态
        $('.login100-form-btn').prop('disabled', true).text('登录中...');
        
        // 调用后端登录API
        $.ajax({
            url: './users/login',
            type: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({ andy: andy, pass: pass }),
            success: function(response) {
                // 处理成功响应
                if (response.status === 200 && response.data) {
                    const user = response.data;
                    
                    // 保存用户信息到localStorage
                    localStorage.setItem('name', user.name || user.andy);
                    localStorage.setItem('role', user.role.toString());
                    localStorage.setItem('userId', user.id.toString());
                    localStorage.setItem('loginTime', new Date().getTime());
                    
                    // 根据角色设置用户角色名称
                    let userRoleName = '普通用户';
                    if (user.role === 31) {
                        userRoleName = '管理员';
                    } else if (user.role === 1) {
                        userRoleName = '普通用户';
                    } else if (user.role === 2) {
                        userRoleName = '生产人员';
                    } else if (user.role === 4) {
                        userRoleName = '采购人员';
                    } else if (user.role === 8) {
                        userRoleName = '仓库人员';
                    }
                    localStorage.setItem('userRoleName', userRoleName);
                    localStorage.setItem('isLoggedIn', 'true');
                    
                    // 跳转到主页面
                    window.location.href = 'index.html';
                } else {
                    alert(response.message || '登录失败，请重试');
                    $('.login100-form-btn').prop('disabled', false).text('登 录');
                }
            },
            error: function(xhr, status, error) {
                // 处理错误响应
                let errorMsg = '登录失败，请检查网络连接';
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    errorMsg = xhr.responseJSON.message;
                } else if (xhr.status === 401) {
                    errorMsg = '用户名或密码错误';
                } else if (xhr.status === 500) {
                    errorMsg = '服务器错误，请稍后重试';
                }
                alert(errorMsg);
                $('.login100-form-btn').prop('disabled', false).text('登 录');
            }
        });
    };
    
    // 为了兼容性，保留原有的ID选择器支持
    function loginCompatibility(inputArray) {
        // 先尝试使用新的方式
        login();
    };

    // 注销按钮点击事件
    $("#logout-btn").click(function () {
        localStorage.removeItem("name"); // 清除本地存储中的用户名
        checkLoginStatus(); // 更新登录状态
    });
})(jQuery);