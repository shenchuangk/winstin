package com.kucun.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.kucun.Service.UserService;
import com.kucun.entity.Information;
import com.kucun.entity.User;
import com.kucun.repository.UserRepository;

import java.util.Map;




@RestController
@RequestMapping("/users")
public class UserController {

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private UserService userService;

    @PostMapping(value="/login")
   
    public Information LoginUser(@RequestBody User userDetails) throws JsonProcessingException{

    	User user = userService.LoginUser(userDetails.getAndy(), userDetails.getPass());
    	if (user!=null) {
    		return Information.NewSuccess(user);
		} else {
			return Information.NewFail("账号密码不匹配");
		}
    	
    }
    
    /**
     * 修改密码接口
     * @param requestData 包含userId、oldPassword和newPassword的请求数据
     * @return 操作结果
     */
    @PostMapping(value="/changePassword")
    public Information changePassword(@RequestBody Map<String, Object> requestData) {
        try {
            // 从请求数据中获取参数
            Integer userId = Integer.valueOf(requestData.get("userId").toString());
            String oldPassword = requestData.get("oldPassword").toString();
            String newPassword = requestData.get("newPassword").toString();
            
            // 调用服务层方法更新密码
            userService.updatePassword(userId, oldPassword, newPassword);
            
            return Information.NewSuccess("密码修改成功");
        } catch (Exception e) {
            return Information.NewFail(e.getMessage());
        }
    }
   
}