package com.kucun.Service;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * 密码服务类 - 处理密码加密和验证
 */
public class PasswordService {
    
    private static final String ALGORITHM = "SHA-256";
    private static final int SALT_LENGTH = 16;
    
    /**
     * 对密码进行哈希加密
     * @param password 原始密码
     * @return 加密后的密码
     */
    public static String hashPassword(String password) {
        if (password == null || password.isEmpty()) {
            return password;
        }
        
        try {
            // 生成盐值
            SecureRandom random = new SecureRandom();
            byte[] salt = new byte[SALT_LENGTH];
            random.nextBytes(salt);
            
            // 创建MessageDigest实例
            MessageDigest md = MessageDigest.getInstance(ALGORITHM);
            md.update(salt);
            
            // 对密码进行哈希
            byte[] hashedPassword = md.digest(password.getBytes("UTF-8"));
            
            // 将盐值和哈希值组合并编码为Base64
            byte[] combined = new byte[salt.length + hashedPassword.length];
            System.arraycopy(salt, 0, combined, 0, salt.length);
            System.arraycopy(hashedPassword, 0, combined, salt.length, hashedPassword.length);
            
            return Base64.getEncoder().encodeToString(combined);
        } catch (Exception e) {
            throw new RuntimeException("密码加密失败", e);
        }
    }
    
    /**
     * 验证密码
     * @param password 原始密码
     * @param hashedPassword 已加密的密码
     * @return 是否匹配
     */
    public static boolean verifyPassword(String password, String hashedPassword) {
        if (password == null || hashedPassword == null) {
            return false;
        }
        
        try {
            // 解码Base64
            byte[] combined = Base64.getDecoder().decode(hashedPassword);
            
            // 提取盐值
            byte[] salt = new byte[SALT_LENGTH];
            System.arraycopy(combined, 0, salt, 0, SALT_LENGTH);
            
            // 提取哈希值
            byte[] hash = new byte[combined.length - SALT_LENGTH];
            System.arraycopy(combined, SALT_LENGTH, hash, 0, hash.length);
            
            // 使用相同的盐值对输入密码进行哈希
            MessageDigest md = MessageDigest.getInstance(ALGORITHM);
            md.update(salt);
            byte[] testHash = md.digest(password.getBytes("UTF-8"));
            
            // 比较哈希值
            return MessageDigest.isEqual(hash, testHash);
        } catch (Exception e) {
            return false;
        }
    }
    
    /**
     * 简单的MD5加密（向后兼容）
     * @param password 原始密码
     * @return MD5加密后的密码
     */
    public static String md5Hash(String password) {
        if (password == null || password.isEmpty()) {
            return password;
        }
        
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] hashBytes = md.digest(password.getBytes("UTF-8"));
            
            StringBuilder sb = new StringBuilder();
            for (byte b : hashBytes) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new RuntimeException("MD5加密失败", e);
        }
    }
}