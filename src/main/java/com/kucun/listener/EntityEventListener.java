package com.kucun.listener;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import com.kucun.config.WebSocketTopicConfig;
import com.kucun.event.EntityChangeEvent;

import java.util.HashMap;
import java.util.Map;

/**
 * 实体事件监听器
 * 监听JPA实体生命周期事件，并通过WebSocket向对应实体主题发送统一结构的消息：
 * { entity: 实体对象, operation: 实体事件(create|update|delete), entityType: 实体类名 }
 * 使用@TransactionalEventListener确保事件处理在事务提交后执行
 */
@Component
public class EntityEventListener {

    private static final Logger logger = LoggerFactory.getLogger(EntityEventListener.class);

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    /**
     * 处理实体变更事件
     * @param event 实体变更事件
     */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleEntityChangeEvent(EntityChangeEvent event) {
        logger.info("接收到实体变更事件: {} - {}", 
                   event.getSource().getClass().getSimpleName(), 
                   event.getOperation());
        
        try {
            Object entity = event.getSource();
            String operation = event.getOperation().toString().toLowerCase();
            dispatchEntityEvent(entity, operation);
        } catch (Exception e) {
            logger.error("处理实体变更事件时发生错误", e);
        }
    }

    /**
     * 将统一结构消息发送到对应实体类型主题
     */
    private void dispatchEntityEvent(Object entity, String operation) {
        if (entity == null) return;

        Map<String, Object> message = new HashMap<>();
        message.put("entity", entity);
        message.put("operation", operation);
        message.put("entityType", entity.getClass().getSimpleName());

        try {
            String topic = WebSocketTopicConfig.getEntityTopic(entity.getClass());
            messagingTemplate.convertAndSend(topic, message);
            logger.info("已发送实体事件: {} - {} -> {}", message.get("entityType"), operation, topic);
        } catch (Exception e) {
            logger.error("发送WebSocket消息失败: {} - {}", message.get("entityType"), operation, e);
        }
    }
}