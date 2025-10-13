package com.kucun.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.kucun.Service.SoftDeleteService;
import com.kucun.entity.Information;

import java.util.List;
import java.util.Map;
import java.util.HashMap;

/**
 * 软删除管理控制器
 * 提供统一的软删除、恢复和管理接口
 * 
 * @author KuCun System
 * @version 1.0
 * @since 1.0
 */
@RestController
@RequestMapping("/api/soft-delete")
@CrossOrigin(origins = "*")
public class SoftDeleteController {

    private static final Logger logger = LoggerFactory.getLogger(SoftDeleteController.class);

    @Autowired
    private SoftDeleteService softDeleteService;

    /**
     * 软删除指定实体
     * 
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 删除结果
     */
    @DeleteMapping("/{entityName}/{id}")
    public Information softDelete(
            @PathVariable String entityName,
            @PathVariable Integer id) {
        
        try {
            logger.info("接收到软删除请求: {} ID: {}", entityName, id);
            
            boolean success = softDeleteService.softDelete(entityName, id);
            
            if (success) {
                return Information.NewSuccess("软删除成功");
            } else {
                return Information.NewFail("软删除失败，实体可能不存在或已删除");
            }
            
        } catch (Exception e) {
            logger.error("软删除操作异常: {} ID: {} - {}", entityName, id, e.getMessage(), e);
            return Information.NewFail("软删除操作失败: " + e.getMessage());
        }
    }

    /**
     * 批量软删除
     * 
     * @param entityName 实体名称
     * @param ids 实体ID列表
     * @return 删除结果
     */
    @DeleteMapping("/{entityName}/batch")
    public Information batchSoftDelete(
            @PathVariable String entityName,
            @RequestBody List<Integer> ids) {
        
        try {
            logger.info("接收到批量软删除请求: {} IDs: {}", entityName, ids);
            
            if (ids == null || ids.isEmpty()) {
                return Information.NewFail("ID列表不能为空");
            }
            
            int deletedCount = softDeleteService.batchSoftDelete(entityName, ids);
            
            Map<String, Object> result = new HashMap<>();
            result.put("deletedCount", deletedCount);
            result.put("totalRequested", ids.size());
            
            return Information.NewSuccess(result);
            
        } catch (Exception e) {
            logger.error("批量软删除操作异常: {} IDs: {} - {}", entityName, ids, e.getMessage(), e);
            return Information.NewFail("批量软删除操作失败: " + e.getMessage());
        }
    }

    /**
     * 恢复软删除的实体
     * 
     * @param entityName 实体名称
     * @param id 实体ID
     * @return 恢复结果
     */
    @PutMapping("/{entityName}/{id}/restore")
    public Information restore(
            @PathVariable String entityName,
            @PathVariable Integer id) {
        
        try {
            logger.info("接收到恢复请求: {} ID: {}", entityName, id);
            
            boolean success = softDeleteService.restore(entityName, id);
            
            if (success) {
                return Information.NewSuccess("恢复成功");
            } else {
                return Information.NewFail("恢复失败，实体可能不存在或未删除");
            }
            
        } catch (Exception e) {
            logger.error("恢复操作异常: {} ID: {} - {}", entityName, id, e.getMessage(), e);
            return Information.NewFail("恢复操作失败: " + e.getMessage());
        }
    }

    /**
     * 批量恢复软删除的实体
     * 
     * @param entityName 实体名称
     * @param ids 实体ID列表
     * @return 恢复结果
     */
    @PutMapping("/{entityName}/batch/restore")
    public Information batchRestore(
            @PathVariable String entityName,
            @RequestBody List<Integer> ids) {
        
        try {
            logger.info("接收到批量恢复请求: {} IDs: {}", entityName, ids);
            
            if (ids == null || ids.isEmpty()) {
                return Information.NewFail("ID列表不能为空");
            }
            
            int restoredCount = softDeleteService.batchRestore(entityName, ids);
            
            Map<String, Object> result = new HashMap<>();
            result.put("restoredCount", restoredCount);
            result.put("totalRequested", ids.size());
            
            return Information.NewSuccess(result);
            
        } catch (Exception e) {
            logger.error("批量恢复操作异常: {} IDs: {} - {}", entityName, ids, e.getMessage(), e);
            return Information.NewFail("批量恢复操作失败: " + e.getMessage());
        }
    }

    /**
     * 获取已删除的实体列表
     * 
     * @param entityName 实体名称
     * @return 已删除的实体列表
     */
    @GetMapping("/{entityName}/deleted")
    public Information getDeletedEntities(@PathVariable String entityName) {
        try {
            logger.info("接收到查询已删除实体请求: {}", entityName);
            
            List<?> deletedEntities = softDeleteService.findAllDeleted(entityName);
            
            Map<String, Object> result = new HashMap<>();
            result.put("entityName", entityName);
            result.put("deletedEntities", deletedEntities);
            result.put("count", deletedEntities.size());
            
            return Information.NewSuccess(result);
            
        } catch (Exception e) {
            logger.error("查询已删除实体异常: {} - {}", entityName, e.getMessage(), e);
            return Information.NewFail("查询已删除实体失败: " + e.getMessage());
        }
    }

    /**
     * 获取实体统计信息
     * 
     * @param entityName 实体名称
     * @return 统计信息
     */
    @GetMapping("/{entityName}/statistics")
    public Information getStatistics(@PathVariable String entityName) {
        try {
            logger.info("接收到统计信息请求: {}", entityName);
            
            SoftDeleteService.EntityStatistics stats = softDeleteService.getStatistics(entityName);
            
            return Information.NewSuccess(stats);
            
        } catch (Exception e) {
            logger.error("获取统计信息异常: {} - {}", entityName, e.getMessage(), e);
            return Information.NewFail("获取统计信息失败: " + e.getMessage());
        }
    }

    

   

    /**
     * 获取软删除服务状态
     * 
     * @return 服务状态信息
     */
    @GetMapping("/status")
    public Information getServiceStatus() {
        try {
            Map<String, Object> status = new HashMap<>();
            status.put("serviceName", "SoftDeleteService");
            status.put("status", "运行中");
            status.put("description", "统一软删除管理服务");
            
            return Information.NewSuccess(status);
            
        } catch (Exception e) {
            logger.error("获取服务状态异常: {}", e.getMessage(), e);
            return Information.NewFail("获取服务状态失败: " + e.getMessage());
        }
    }
}