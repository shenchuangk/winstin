// 文件路径: kucun/controller/GlobalExceptionHandler.java
package com.kucun.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.servlet.NoHandlerFoundException;

import com.kucun.entity.Information;

@ControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Information> handleException(Exception ex) {
        // 对于REST控制器，返回JSON格式的错误信息而不是视图
        Information errorInfo = Information.NewFail("服务器内部错误: " + ex.getMessage());
        return new ResponseEntity<>(errorInfo, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @ExceptionHandler(NoHandlerFoundException.class)
    public ResponseEntity<Information> handleNotFound(NoHandlerFoundException ex) {
        // 对于REST控制器，返回JSON格式的404错误信息
        Information errorInfo = Information.NewFail("资源未找到: " + ex.getRequestURL());
        return new ResponseEntity<>(errorInfo, HttpStatus.NOT_FOUND);
    }
}
