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
   
}