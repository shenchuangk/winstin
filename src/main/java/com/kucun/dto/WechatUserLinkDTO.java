package com.kucun.dto;

/**
 * 微信用户关联已有系统用户请求DTO
 */
public class WechatUserLinkDTO {
    private Integer wechatUserId;
    private Integer existingUserId;
    
    // Getters and Setters
    public Integer getWechatUserId() {
        return wechatUserId;
    }
    
    public void setWechatUserId(Integer wechatUserId) {
        this.wechatUserId = wechatUserId;
    }
    
    public Integer getExistingUserId() {
        return existingUserId;
    }
    
    public void setExistingUserId(Integer existingUserId) {
        this.existingUserId = existingUserId;
    }
}