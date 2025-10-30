package com.kucun.util;

import com.kucun.entity.Permission;
import com.kucun.entity.User;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.io.PrintWriter;

/**
 * 权限验证工具类
 * 提供权限检查和验证的工具方法
 */
public class PermissionUtil {
    
    /**
     * 检查用户是否拥有指定权限
     * @param user 用户对象
     * @param permission 权限枚举
     * @return 是否拥有权限
     */
    public static boolean hasPermission(User user, Permission permission) {
        if (user == null || permission == null) {
            return false;
        }
        return user.hasPermission(permission);
    }
    
    /**
     * 检查用户是否拥有多个权限中的至少一个
     * @param user 用户对象
     * @param permissions 权限枚举数组
     * @return 是否拥有任一权限
     */
    public static boolean hasAnyPermission(User user, Permission... permissions) {
        if (user == null || permissions == null || permissions.length == 0) {
            return false;
        }
        return user.hasAnyPermission(permissions);
    }
    
    /**
     * 检查用户是否拥有所有指定权限
     * @param user 用户对象
     * @param permissions 权限枚举数组
     * @return 是否拥有所有权限
     */
    public static boolean hasAllPermissions(User user, Permission... permissions) {
        if (user == null || permissions == null || permissions.length == 0) {
            return false;
        }
        return user.hasAllPermissions(permissions);
    }
    
    /**
     * 检查用户权限并在无权限时返回错误响应
     * @param request 请求对象
     * @param response 响应对象
     * @param user 用户对象
     * @param permission 需要的权限
     * @return 是否有权限
     */
    public static boolean checkPermissionAndRespond(HttpServletRequest request, 
                                                 HttpServletResponse response, 
                                                 User user, 
                                                 Permission permission) {
        if (!hasPermission(user, permission)) {
            sendNoPermissionResponse(response);
            return false;
        }
        return true;
    }
    
    /**
     * 发送无权限响应
     * @param response 响应对象
     */
    public static void sendNoPermissionResponse(HttpServletResponse response) {
        try {
            response.setContentType("application/json;charset=UTF-8");
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            PrintWriter out = response.getWriter();
            out.write("{\"status\":403,\"message\":\"无权限访问此资源\"}");
            out.flush();
            out.close();
        } catch (IOException e) {
            e.printStackTrace();
        }
    }
    
    /**
     * 获取用户需要的权限值
     * @param permissions 权限枚举数组
     * @return 权限值
     */
    public static int getRequiredPermissionValue(Permission... permissions) {
        return Permission.combinePermissions(permissions);
    }
    
    /**
     * 判断是否是管理权限（拥有管理权限的用户）
     * @param user 用户对象
     * @return 是否是管理员
     */
    public static boolean isAdmin(User user) {
        return hasPermission(user, Permission.MANAGE);
    }
}