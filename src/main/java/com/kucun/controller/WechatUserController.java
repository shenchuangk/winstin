package com.kucun.controller;


import com.kucun.Service.WechatUserService;
import com.kucun.entity.WechatUser;
import com.kucun.dto.WechatRegisterRequestDTO;
import com.kucun.entity.Information;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/wechat")
public class WechatUserController {

    private final WechatUserService wechatUserService;

    @Autowired
    public WechatUserController(WechatUserService wechatUserService) {
        this.wechatUserService = wechatUserService;
    }

    /**
     * 微信小程序用户注册申请接口
     */
    @PostMapping("/register")
    public Information registerWechatUser(@RequestBody WechatRegisterRequestDTO requestDTO) {
        try {
            WechatUser wechatUser = wechatUserService.registerWechatUser(requestDTO);
            Map<String, Object> result = new HashMap<>();
            result.put("message", "注册申请已提交，等待管理员审核");
            result.put("wechatUser", wechatUser);
            return Information.NewSuccess(result);
        } catch (RuntimeException e) {
            return Information.NewFail(e.getMessage());
        }
    }
}