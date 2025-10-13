package com.kucun.aspect;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Pointcut;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kucun.entity.Information;

import org.springframework.beans.factory.annotation.Autowired;
import jakarta.servlet.http.HttpServletResponse;
import java.util.HashMap;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Arrays;

@Aspect
@Component
public class LoggingAspect {

    private static final Logger logger = LoggerFactory.getLogger(LoggingAspect.class);

    @Autowired
    private ObjectMapper objectMapper;

    // 定义切入点，拦截所有控制器方法
    @Pointcut("execution(* com.kucun.controller..*(..))")
    public void controllerPointcut() {}

    // 环绕通知记录请求和响应数据
    @Around("controllerPointcut()")
    public Object logAround(ProceedingJoinPoint joinPoint) throws Throwable {
        // 获取请求信息
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        HttpServletRequest request = attributes.getRequest();

        // 记录请求数据
        logger.info("Request URL: {}", request.getRequestURL());
        logger.info("Request Method: {}", request.getMethod());
        // 记录请求参数
        Map<String, String[]> paramMap = request.getParameterMap();
        Map<String, Object> params = new HashMap<>();
        paramMap.forEach((key, values) -> params.put(key, Arrays.toString(values)));
        
        // 处理POST请求的JSON参数
        if ("POST".equalsIgnoreCase(request.getMethod())) {
            for (Object arg : joinPoint.getArgs()) {
                if (arg != null && !(arg instanceof HttpServletRequest) && !(arg instanceof HttpServletResponse)) {
                    try {
                        params.put("requestBody", objectMapper.writeValueAsString(arg));
                    } catch (Exception e) {
                        params.put("requestBody", arg.toString());
                    }
                }
            }
        }
        logger.info("Request Parameters: {}", objectMapper.writeValueAsString(params));

        // 执行目标方法
        Object result =  joinPoint.proceed();

        // 记录响应数据
        // 记录响应JSON数据
        try {
            String responseJson = result.toString();
            logger.info("Response JSON: {}", responseJson);
        } catch (Exception e) {
            logger.info("Response Data: {}", result);
        }

        return result;
    }
}