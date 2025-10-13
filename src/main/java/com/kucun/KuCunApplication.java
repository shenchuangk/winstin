package com.kucun;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;

/**
 * 库存管理系统主启动类
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@SpringBootApplication
public class KuCunApplication extends SpringBootServletInitializer {

    /**
     * 应用程序入口点
     * 
     * @param args 命令行参数
     */
    public static void main(String[] args) {
        SpringApplication.run(KuCunApplication.class, args);
    }
}