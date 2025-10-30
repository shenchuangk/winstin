package com.kucun.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.transaction.annotation.Transactional;

import com.kucun.Service.BancaiService;
import com.kucun.entity.Information;

import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestBody;
import java.util.Map;
import java.util.List;
/*
 * 事务控制器
 * 1.事务必须在Service层中进行，不能在AppService中进行。
 * 2.事务必须有事务开始和事务结束，事务开始必须在事务开始前进行，事务结束必须在事务结束后进行。
 * 3.事务必须有事务回滚，事务回滚必须在事务结束后进行。
 * 4.事务必须有事务提交，事务提交必须在事务结束后进行。
 * 5.事务必须有事务异常处理，事务异常处理必须在事务结束后进行。
 * 6.事务必须有事务日志，事务日志必须在事务结束后进行。
 * 7.事务日志必须包含事务名称、事务开始时间、事务结束时间、事务执行时间、事务执行结果、事务执行异常信息。
 */
@RestController
@RequestMapping("/app/transactional")
public class TransactionalController{

    public TransactionalController() {
    }


    @Autowired
    private BancaiService bancaiService;
    /**
     * 库存编辑事务
     * @param {Object} params - 事务参数
     * @param {Number} params.kucunId - 库存ID
     * @param {Number} params.shuliang - 新的库存数量
     * @param {String} params.text - 备注信息
     * @param {Number} params.userId - 用户ID
     * @returns {Promise} 操作结果
     */
    @Transactional(rollbackFor = Exception.class)
    @RequestMapping(value = "/kucunbianji", method = RequestMethod.POST)
    public Information requestMethodName(@RequestBody Map<String, Object> requestBody) {
        try {
            Integer kucunId = parseInteger(requestBody.get("kucunId"));
            Integer shuliang = parseInteger(requestBody.get("shuliang"));
            Integer userId = parseInteger(requestBody.get("userId"));
            String text = (String) requestBody.get("text");

            // 参数校验
            if (kucunId == null || shuliang == null || userId == null) {
                return Information.NewFail("参数不能为空");
            }

            bancaiService.updateKucunAndCreateJinhuo(kucunId, shuliang, userId, text);
            return Information.NewSuccess("库存更新成功");
        } catch (Exception e) {
            throw new RuntimeException("库存更新失败: " + e.getMessage(), e);
        }
    }
    
    
    /**
     * 批量更新订单板材API
     * @param {Object} params - 事务参数
     * @param {Array} params.updates - 更新数据列表，每个元素包含dingdanId、shuliang、text
     * @param {Number} params.userId - 用户ID
     * @param {Number} params.kucunId - 库存ID
     * @returns {Promise} 操作结果
     */
    @Transactional(rollbackFor = Exception.class)
    @RequestMapping(value = "/batchUpdateDingdan_bancai", method = RequestMethod.POST)
    public Information batchUpdateDingdan_bancai(@RequestBody Map<String, Object> requestBody) {
        try {
            // 提取请求参数
            List<Map<String, Object>> updates = (List<Map<String, Object>>) requestBody.get("updates");
            Integer userId = parseInteger(requestBody.get("userId"));
            Integer kucunId = parseInteger(requestBody.get("kucunId"));

            // 参数校验
            if (updates == null || updates.isEmpty()) {
                return Information.NewFail("更新数据不能为空");
            }
            if (userId == null || kucunId == null) {
                return Information.NewFail("用户ID和库存ID不能为空");
            }

            // 调用服务层批量更新方法
            bancaiService.batchUpdateDingdan_bancai(updates, userId, kucunId);
            return Information.NewSuccess("批量更新成功");
        } catch (Exception e) {
            throw new RuntimeException("批量更新失败: " + e.getMessage(), e);
        }
    }
    
    /**
     * 生产消耗事务API
     * 按优先级规则查找并消耗dingdan_bancai记录
     * @param {Object} params - 事务参数
     * @param {Number} params.bancaiId - 板材ID
     * @param {Number} params.shuliang - 消耗数量
     * @param {Number} params.userId - 用户ID
     * @param {Number} params.dingdanId - 订单ID
     * @param {Number} params.chanpinId - 产品ID
     * @param {Number} params.zujianId - 组件ID
     * @returns {Promise} 操作结果
     */
    @Transactional(rollbackFor = Exception.class)
    @RequestMapping(value = "/consumeDingdan_bancai", method = RequestMethod.POST)
    public Information consumeDingdan_bancai(@RequestBody Map<String, Object> requestBody) {
        try {
            // 提取请求参数
            Integer bancaiId = parseInteger(requestBody.get("bancaiId"));
            Integer shuliang = parseInteger(requestBody.get("shuliang"));
            Integer userId = parseInteger(requestBody.get("userId"));
            Integer dingdanId = parseInteger(requestBody.get("dingdanId"));
            Integer chanpinId = parseInteger(requestBody.get("chanpinId"));
            Integer zujianId = parseInteger(requestBody.get("zujianId"));

            // 参数校验
            if (bancaiId == null || shuliang == null || userId == null) {
                return Information.NewFail("板材ID、消耗数量和用户ID不能为空");
            }
            if (shuliang <= 0) {
                return Information.NewFail("消耗数量必须大于0");
            }

            // 调用服务层生产消耗方法（修正参数顺序，并检查结果）
            boolean ok = bancaiService.consumeDingdan_bancai(bancaiId, shuliang, userId, dingdanId, chanpinId, zujianId);
            return ok ? Information.NewSuccess("消耗成功") : Information.NewFail("库存不足或板材不存在");
        } catch (Exception e) {
            throw new RuntimeException("生产消耗失败: " + e.getMessage(), e);
        }
    }

    /**
     * 提交订单板材采购 - 使用事务处理
     * 创建订单板材记录和对应的进货记录
     * @param {Object} params - 事务参数
     * @param {Number} params.dingdanId - 订单ID
     * @param {Number} params.chanpinId - 产品ID
     * @param {Number} params.zujianId - 组件ID
     * @param {Number} params.bancaiId - 板材ID
     * @param {Number} params.shuliang - 订购数量
     * @param {Number} params.price - 价格
     * @param {String} params.text - 备注信息
     * @param {Number} params.userId - 用户ID
     * @returns {Promise} 操作结果
     */
    @Transactional(rollbackFor = Exception.class)
    @RequestMapping(value = "/submitDingdan_bancai", method = RequestMethod.POST)
    public Information submitDingdan_bancai(@RequestBody Map<String, Object> requestBody) {
        try {
            // 安全地提取请求参数，处理字符串到整数的转换
            Integer dingdanId = parseInteger(requestBody.get("dingdanId"));
            Integer chanpinId = parseInteger(requestBody.get("chanpinId")); 
            Integer zujianId = parseInteger(requestBody.get("zujianId"));    
            Integer shuliang = parseInteger(requestBody.get("shuliang"));   
            Integer bancaiId = parseInteger(requestBody.get("bancaiId"));
            Integer userId = parseInteger(requestBody.get("userId")); 
            String text = (String) requestBody.get("text"); // 备注信息

            // 参数校验
            if (bancaiId == null || shuliang == null || userId == null) {
                return Information.NewFail("板材ID、订购数量和用户ID不能为空");
            }
            if (shuliang <= 0) {
                return Information.NewFail("订购数量必须大于0");
            }

            // 调用服务层方法创建订单板材采购记录（包含进货记录创建）
            Integer price = parseInteger(requestBody.get("price")); // 价格参数
            Integer supplierId = parseInteger(requestBody.get("supplierId")); // 供应商ID参数
            
            // 确保参数匹配服务层方法签名
            bancaiService.createDingdan_bancaiPurchase(dingdanId, chanpinId, zujianId, 
                bancaiId, shuliang, price, text);
            
            return Information.NewSuccess("订单板材提交成功，已创建采购记录和进货记录");
        } catch (IllegalArgumentException e) {
            return Information.NewFail(e.getMessage());
        } catch (Exception e) {
            throw new RuntimeException("订单板材提交失败: " + e.getMessage(), e);
        }
    }

    /**
     * 从库存未分配数量中创建dingdan_bancai记录
     * 该事务处理创建dingdan_bancai时的数量从库存未分配的数量中提取
     * @param {Object} params - 事务参数
     * @param {Number} params.dingdanId - 订单ID
     * @param {Number} params.chanpinId - 产品ID
     * @param {Number} params.zujianId - 组件ID
     * @param {Number} params.bancaiId - 板材ID
     * @param {Number} params.shuliang - 需要分配的数量
     * @param {Number} params.userId - 用户ID
     * @param {String} params.text - 备注信息
     * @returns {Promise} 操作结果
     */
    @Transactional(rollbackFor = Exception.class)
    @RequestMapping(value = "/createDingdanBancaiFromUnassigned", method = RequestMethod.POST)
    public Information createDingdanBancaiFromUnassigned(@RequestBody Map<String, Object> requestBody) {
        try {
            // 安全地提取请求参数
            Integer dingdanId = parseInteger(requestBody.get("dingdanId"));
            Integer chanpinId = parseInteger(requestBody.get("chanpinId"));
            Integer zujianId = parseInteger(requestBody.get("zujianId"));
            Integer bancaiId = parseInteger(requestBody.get("bancaiId"));
            Integer shuliang = parseInteger(requestBody.get("shuliang"));
            Integer userId = parseInteger(requestBody.get("userId"));
            String text = (String) requestBody.get("text");

            // 参数校验
            if (bancaiId == null || shuliang == null || userId == null) {
                return Information.NewFail("板材ID、分配数量和用户ID不能为空");
            }
            if (shuliang <= 0) {
                return Information.NewFail("分配数量必须大于0");
            }

            // 调用服务层方法从库存未分配数量中创建dingdan_bancai记录
            bancaiService.createDingdanBancaiFromUnassigned(dingdanId, chanpinId, zujianId, 
                bancaiId, shuliang, userId, text);
            
            return Information.NewSuccess("订单板材创建成功，已从库存未分配数量中分配");
        } catch (IllegalArgumentException e) {
            return Information.NewFail(e.getMessage());
        } catch (Exception e) {
            throw new RuntimeException("订单板材创建失败: " + e.getMessage(), e);
        }
    }

    /**
     * 安全地将Object转换为Integer
     * 支持Integer、String和null值
     * @param value 要转换的值
     * @return 转换后的Integer值，或null
     */
    private Integer parseInteger(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Integer) {
            return (Integer) value;
        }
        if (value instanceof String) {
            String str = (String) value;
            if (str.trim().isEmpty() || "null".equals(str)) {
                return null;
            }
            try {
                return Integer.parseInt(str);
            } catch (NumberFormatException e) {
                return null;
            }
        }
        if (value instanceof Number) {
            return ((Number) value).intValue();
        }
        return null;
    }

}