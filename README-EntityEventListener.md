# 基于JPA实体生命周期的WebSocket变更通知实现

本实现通过JPA的实体生命周期事件监听，自动捕获实体的创建、更新和删除操作，并在事务提交后通过WebSocket向客户端发送变更通知，无需在业务代码中手动发送消息。

## 核心组件

### 1. EntityChangeEvent

`com.kucun.event.EntityChangeEvent`是一个自定义的Spring事件，用于封装实体变更信息：
- 包含发生变更的实体对象
- 记录操作类型（CREATE、UPDATE、DELETE）
- 由JPA生命周期事件触发

### 2. EntityBasis

`com.kucun.entity.EntityBasis`基类添加了以下功能：
- 实现`ApplicationContextAware`接口获取Spring容器
- 使用JPA注解`@PostPersist`、`@PostUpdate`、`@PostRemove`监听实体生命周期事件
- 在事件发生时发布`EntityChangeEvent`事件

### 3. EntityEventListener

`com.kucun.listener.EntityEventListener`监听器：
- 使用`@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`确保在事务提交后处理事件
- 如果事务回滚，事件不会被处理，避免发送错误的变更通知
- 根据实体类型和操作类型构建WebSocket消息
- 通过`SimpMessagingTemplate`发送消息到对应的实体主题

## 工作流程

1. **实体操作**：应用程序执行实体的创建、更新或删除操作
2. **事务提交**：操作在JPA事务中执行并提交
3. **生命周期事件**：事务提交后，JPA触发对应的生命周期事件（@PostPersist等）
4. **事件发布**：EntityBasis中的回调方法发布EntityChangeEvent
5. **事件处理**：EntityEventListener在事务提交后接收并处理事件
6. **WebSocket通知**：构建消息并发送到对应的实体主题

## 使用方法

### 服务端

1. 确保所有实体类继承`EntityBasis`基类
2. 实体类将自动参与变更通知机制，无需额外配置

### 客户端

客户端可以通过WebSocket订阅感兴趣的实体主题，格式为：`/topic/{entityType}-updates`

例如，订阅用户实体的变更：
```javascript
// 订阅用户实体变更通知
sockjsClient.subscribe('/topic/user-updates', function(message) {
    const data = JSON.parse(message.body);
    console.log(`收到${data.operation}操作通知:`, data.entity);
    // 根据操作类型更新UI
});
```

## 事务安全

- 使用`@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`确保事件处理在事务提交后执行
- 避免了在事务未提交时发送消息导致的不一致问题
- 如果事务回滚，实体变更不会生效，相应的WebSocket消息也不会发送

## 错误处理

- WebSocket消息发送过程包含在try-catch块中
- 发送失败时会记录错误日志，但不会影响实体操作
- 确保即使WebSocket服务异常，也不会影响核心业务逻辑

## 与Spring Data REST的区别

此实现与之前基于Spring Data REST的方案相比：
- 不依赖Spring Data REST，可用于任何JPA实体操作场景
- 通过JPA生命周期事件直接捕获变更，覆盖范围更广
- 事务安全性更高，确保数据一致性
- 实现更加简洁，配置更少

## 性能考虑

- 事件处理和消息发送在事务提交后异步执行，不影响主要业务流程
- 客户端可以选择性订阅感兴趣的实体主题，减少不必要的网络流量
- 消息内容使用Jackson自动序列化，格式统一且易于处理