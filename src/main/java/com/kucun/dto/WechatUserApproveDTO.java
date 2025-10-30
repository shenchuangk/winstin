package com.kucun.dto;

/**
 * 微信用户审核请求DTO
 */
public class WechatUserApproveDTO {
    private Integer wechatUserId;
    private String manualAccount; // 手动输入的账号，可选
    private String manualPassword; // 手动输入的密码，可选
    
    // Getters and Setters
    public Integer getWechatUserId() {
        return wechatUserId;
    }
    
    public void setWechatUserId(Integer wechatUserId) {
        this.wechatUserId = wechatUserId;
    }
    
    public String getManualAccount() {
        return manualAccount;
    }
    
    public void setManualAccount(String manualAccount) {
        this.manualAccount = manualAccount;
    }
    
    public String getManualPassword() {
        return manualPassword;
    }
    
    public void setManualPassword(String manualPassword) {
        this.manualPassword = manualPassword;
    }
}