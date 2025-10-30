package com.kucun.controller;


import com.kucun.Service.WechatUserService;
import com.kucun.entity.WechatUser;
import com.kucun.dto.WechatRegisterRequestDTO;
import com.kucun.dto.WechatUserApproveDTO;
import com.kucun.dto.WechatUserLinkDTO;
import com.kucun.entity.Information;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/app/wechat")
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
    
    /**
     * 获取微信用户列表（支持状态过滤）
     */
    @GetMapping("/list")
    public Information list(@RequestParam(required = false) Integer status) {
        try {
            List<WechatUser> users;
            if (status != null) {
                users = wechatUserService.findByStatus(status);
            } else {
                users = wechatUserService.findAll();
            }
            return Information.NewSuccess(users);
        } catch (Exception e) {
            return Information.NewFail(e.getMessage());
        }
    }
    
    /**
     * 审核通过微信用户并创建系统账号
     */
    @PostMapping("/approve")
    public Information approve(@RequestBody WechatUserApproveDTO approveDTO) {
        try {
            // 调用服务层进行审核并创建系统用户
            Object result = wechatUserService.approveWechatUser(
                    approveDTO.getWechatUserId(),
                    approveDTO.getManualAccount(),
                    approveDTO.getManualPassword());
            
            Map<String, Object> data = new HashMap<>();
            data.put("systemUser", result);
            data.put("message", "审核通过，系统账号创建成功");
            
            return Information.NewSuccess(data);
        } catch (Exception e) {
            return Information.NewFail(e.getMessage());
        }
    }
    
    /**
     * 拒绝微信用户申请
     */
    @PostMapping("/reject")
    public Information reject(@RequestBody Map<String, Integer> request) {
        try {
            Integer wechatUserId = request.get("wechatUserId");
            if (wechatUserId == null) {
                return Information.NewFail("微信用户ID不能为空");
            }
            
            wechatUserService.rejectWechatUser(wechatUserId, null);
            return Information.NewSuccess("拒绝申请成功");
        } catch (Exception e) {
            return Information.NewFail(e.getMessage());
        }
    }
    
    /**
     * 关联已有系统用户
     */
    @PostMapping("/linkExistingUser")
    public Information linkExistingUser(@RequestBody WechatUserLinkDTO linkDTO) {
        try {
            Object result = wechatUserService.linkExistingUser(
                    linkDTO.getWechatUserId(),
                    linkDTO.getExistingUserId());
            
            Map<String, Object> data = new HashMap<>();
            data.put("systemUser", result);
            data.put("message", "关联已有系统账号成功");
            
            return Information.NewSuccess(data);
        } catch (Exception e) {
            return Information.NewFail(e.getMessage());
        }
    }
    
    /**
     * 根据ID获取微信用户详情
     */
    @GetMapping("/getById")
    public Information getById(@RequestParam Integer id) {
        try {
            WechatUser user = wechatUserService.findById(id).orElse(null);
            if (user == null) {
                return Information.NewFail("用户不存在");
            }
            return Information.NewSuccess(user);
        } catch (Exception e) {
            return Information.NewFail(e.getMessage());
        }
    }
}