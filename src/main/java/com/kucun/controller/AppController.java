package com.kucun.controller;


import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kucun.Service.AppService;
import com.kucun.Service.DynamicRepositoryService;
import com.kucun.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;


import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.validation.Valid;

@RestController
@RequestMapping("/app")
public class AppController {


    @Autowired
    private AppService appService;

    @Autowired
    private ObjectMapper objectMapper;
    private  Map<String, Class<?>> ENTITY_MAP  ;
    private DynamicRepositoryService dynamicRepositoryService;
    
    

    @Autowired
    public AppController(
        DynamicRepositoryService dynamicRepositoryService,
        AppService appService,
        ObjectMapper objectMapper
    ) {
        this.ENTITY_MAP = dynamicRepositoryService.getStringClassMap();
        this.appService = appService;
        this.objectMapper = objectMapper;
        this.dynamicRepositoryService = dynamicRepositoryService;
    }
    
 
    
    // ====================== 数据查询 ======================
    /**
    *
    * @return 
     */
    @GetMapping("/all")
    public Information getAllData(
        @RequestParam(value = "since",required=false) 
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Date since
    )  {


        Information information = null;
        try {
              if(since == null)
                    information= appService.getAllData();
                else
                    information= appService.getUpdatesSince(since);
        } catch (Exception e) {
         
            // TODO: handle exception
            information= Information.NewFail(e.getMessage());
        }
     
        return information;
    }

    
    
    // 添加保存全部数据的API端点
    @PostMapping("/save-all")
    public Information saveAllData(@RequestBody Map<String, List<?>> allData) {
        try {
            return appService.saveAllData(allData);
        } catch (Exception e) {
            return Information.NewFail("保存全部数据失败: " + e.getMessage());
        }
    }
    
    @GetMapping("/status")
    public Information status() {
        try {
            return Information.NewSuccess(dynamicRepositoryService.getServiceStatus());
        } catch (Exception e) {
            return Information.NewFail("状态查询失败: " + e.getMessage());
        }
    }

    @GetMapping("/all/{entityType}")
    public Information getEntityData(@PathVariable String entityType, 
            @RequestParam(value = "since",required=false) 
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Date since) {


        try {
            if(since == null)
                return appService.getEntityData(entityType.toLowerCase());
            else
                return appService.getEntityUpdatesSince(entityType.toLowerCase(), since);
        } catch (Exception e) {
            return Information.NewFail(e.getMessage());
        }
    }
   // ====================== 批量实体查询接口 ======================
    
    /**
     * 批量查询实体数据
     * @param entityRequests 实体请求数组，每个元素包含entityType和id
     * @return 按实体类型分组的实体数据
     */
    @PostMapping("/batch-query")
    public Information batchQueryEntities(@RequestBody List<Map<String, Object>> entityRequests) {
        try {
            return appService.batchQueryEntities(entityRequests);
        } catch (Exception e) {
            return Information.NewFail("批量查询失败: " + e.getMessage());
        }
    }
    
    // ====================== CRUD操作 ======================
    
    @PostMapping("/add/{entityType}")
    public Information addEntity(
        @PathVariable String entityType, 
        @RequestBody @Valid Map<String, Object> requestBody
    ) {
        return handleEntityOperation(entityType, requestBody, "add");
    }

    @PostMapping("/select/{entityType}")
    public Information queryEntity(
        @PathVariable String entityType, 
        @RequestBody Map<String, Object> requestBody
    ) {
        return handleEntityOperation(entityType, requestBody, "select");
    }

    @PostMapping("/delete/{entityType}")
    public Information deleteEntity(
        @PathVariable String entityType, 
        @RequestBody Map<String, Object> requestBody
    ) {
        return handleEntityOperation(entityType, requestBody, "delete");
    }

    @PostMapping("/update/{entityType}")
    public Information updateEntity(
        @PathVariable String entityType, 
        @RequestBody Map<String, Object> requestBody
    ) {
        return handleEntityOperation(entityType, requestBody, "update");
    }

    // ====================== 核心辅助方法 ======================
    
    private Information handleEntityOperation(
        String entityType, 
        Map<String, Object> requestBody, 
        String operation
    ) {
    
        String normalizedType = entityType.toLowerCase();
        
        
        
        
        Class<?> entityClass = ENTITY_MAP.get(normalizedType);
        
        if (entityClass == null) {
            return Information.NewFail("不支持的实体类型: " + entityType);
        }
        
        try {
            Object entity = objectMapper.convertValue(requestBody, entityClass);
            //System.out.println(Information.NewSuccess(requestBody).DataJson());
            
            
            
            switch (operation) {
                case "add":
                    return appService.addEntity(entity);
                case "select":
                    return appService.queryEntity((EntityBasis) entity);
                case "delete":
                    // 确保实体实现了EntityBasis接口
                    if (entity instanceof EntityBasis) {
                        return appService.deleteEntity((EntityBasis) entity);
                    } else {
                        return Information.NewFail("删除操作需要实体实现EntityBasis接口");
                    }
                case "update":
                    return appService.updateEntity(entity);
                default:
                    return Information.NewFail("无效的操作类型");
            }
        } catch (Exception e) {
            return Information.NewFail(operation + "操作失败: " + e.getMessage());
        }
    }
}