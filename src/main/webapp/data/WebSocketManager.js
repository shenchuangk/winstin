// @ts-nocheck

/**
 * WebSocket管理器类
 * 按照SocketJS -> 原生WebSocket -> 轮询的优先顺序实现数据更新
 * 用于实时接收服务器数据更新
 */
class WebSocketManager {
  constructor(dataManager) {
    this.dataManager = dataManager;
    this.socket = null;
    this.stompClient = null;
    this.nativeWebSocket = null;
    this.connected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000; // 3秒后尝试重连
    this.connectedCallbacks = [];
    this.disconnectedCallbacks = [];
    this.errorCallbacks = [];
    this.messageCallbacks = [];
    this.connectionType = null; // 'sockjs' or 'native'
    
    console.log('WebSocketManager initialized');
    
    // 实体主题映射
    this.entityTopics = {
      bancais: '/topic/bancai-updates',
      dingdans: '/topic/dingdan-updates',
      mupis: '/topic/mupi-updates',
      chanpins: '/topic/chanpin-updates',
      kucuns: '/topic/kucun-updates',
      chanpin_zujians: '/topic/chanpin_zujian-updates',
      dingdan_bancais: '/topic/dingdan_bancai-updates',
      zujians: '/topic/zujian-updates',
      caizhis: '/topic/caizhi-updates',
      dingdan_chanpins: '/topic/dingdan_chanpin-updates',
      users: '/topic/user-updates',
      jinhuos: '/topic/jinhuo-updates'
    };
    
    // 初始化连接 - 按照优先顺序尝试
    this.connect();
    
    // 监听网络状态变化
    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));
  }
  
  /**
   * 建立WebSocket连接 - 按照优先顺序尝试
   */
  connect() {
    this.tryConnectWithSockJS()
      .catch(() => {
        console.log('SockJS连接失败，尝试使用原生WebSocket');
        return this.tryConnectWithNativeWebSocket();
      })
      .catch((error) => {
        console.error('所有WebSocket连接方式都失败了，将回退到轮询:', error);
        this.triggerErrorCallbacks(error);
        this.scheduleReconnect();
      });
  }
  
  /**
   * 尝试使用SockJS连接
   */
  tryConnectWithSockJS() {
    return new Promise((resolve, reject) => {
      try {
        // 确保SockJS和Stomp库已加载
        if (typeof SockJS === 'undefined' || typeof Stomp === 'undefined') {
          console.error('SockJS or Stomp library not loaded');
          reject('Libraries not loaded');
          return;
        }
        
        // 检查当前环境
        console.log('Current origin:', window.location.origin);
        
        // 创建SockJS连接 - 修复连接URL构建方式
        // 直接使用相对路径，让浏览器自动处理协议和主机
        const socketUrl = `${this.dataManager.baseUrl}/ws`;
        console.log('Connecting to WebSocket via SockJS:', socketUrl);
        
        // 设置连接超时
        const timeoutId = setTimeout(() => {
          console.error('SockJS connection timeout');
          this.disconnect();
          reject('Connection timeout');
        }, 5000); // 5秒超时
        
        this.socket = new SockJS(socketUrl);
        
        // 创建STOMP客户端
        this.stompClient = Stomp.over(this.socket);
        // 启用调试日志以便于排查问题
        this.stompClient.debug = (str) => {
          console.log('STOMP debug:', str);
        };
        
        // 连接STOMP服务器
        console.log('Attempting STOMP connection...');
        this.stompClient.connect({}, 
          (frame) => {
            clearTimeout(timeoutId);
            this.connectionType = 'sockjs';
            this.handleConnectSuccess(frame);
            resolve();
          },
          (error) => {
            clearTimeout(timeoutId);
            console.error('SockJS connection failed:', error);
            this.handleConnectError(error);
            reject(error);
          }
        );
      } catch (error) {
        console.error('WebSocket connection error in tryConnectWithSockJS() method:', error);
        reject(error);
      }
    });
  }
  
  /**
   * 尝试使用原生WebSocket连接
   */
  tryConnectWithNativeWebSocket() {
    return new Promise((resolve, reject) => {
      try {
        // 检查浏览器是否支持原生WebSocket
        if (!window.WebSocket) {
          console.error('Native WebSocket not supported');
          reject('Native WebSocket not supported');
          return;
        }
        
        // 构建原生WebSocket URL
        // 将HTTP/HTTPS转换为WS/WSS
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const wsPath = `${this.dataManager.baseUrl}/ws-native`; // 假设服务器支持原生WebSocket的端点
        const socketUrl = `${protocol}//${host}${wsPath}`;
        
        console.log('Connecting to WebSocket via native:', socketUrl);
        
        // 设置连接超时
        const timeoutId = setTimeout(() => {
          console.error('Native WebSocket connection timeout');
          if (this.nativeWebSocket) {
            this.nativeWebSocket.close();
          }
          reject('Connection timeout');
        }, 5000); // 5秒超时
        
        // 创建原生WebSocket连接
        this.nativeWebSocket = new WebSocket(socketUrl);
        
        // 设置事件处理器
        this.nativeWebSocket.onopen = (event) => {
          clearTimeout(timeoutId);
          this.connectionType = 'native';
          console.log('Native WebSocket连接成功:', event);
          this.connected = true;
          this.reconnectAttempts = 0;
          
          // 触发连接成功回调
          this.triggerConnectedCallbacks();
          resolve();
        };
        
        this.nativeWebSocket.onmessage = (event) => {
          try {
            // 解析消息
            const message = JSON.parse(event.data);
            const { entity, operation, data } = message;
            
            if (entity && operation && data) {
              console.log(`通过原生WebSocket接收到${entity}实体更新:`, data);
              
              // 更新本地数据
              this.dataManager.updateLocalData(operation, entity, data);
              
              // 触发回调
              this.dataManager.triggerCallbacks(operation, entity, data);
              this.dataManager.triggerCallbacks(operation, `${entity}s`, data);
            }
          } catch (error) {
            console.error('处理原生WebSocket消息失败:', error);
          }
        };
        
        this.nativeWebSocket.onerror = (error) => {
          clearTimeout(timeoutId);
          console.error('原生WebSocket连接错误:', error);
          this.handleConnectError(error);
          reject(error);
        };
        
        this.nativeWebSocket.onclose = () => {
          console.log('原生WebSocket连接关闭');
          if (this.connected) {
            this.connected = false;
            this.triggerDisconnectedCallbacks();
            this.scheduleReconnect();
          }
        };
        
      } catch (error) {
        console.error('WebSocket connection error in tryConnectWithNativeWebSocket() method:', error);
        reject(error);
      }
    });
  }
  
  /**
   * 连接成功回调
   */
  handleConnectSuccess(frame) {
    console.log('WebSocket连接成功:', frame);
    this.connected = true;
    this.reconnectAttempts = 0;
    
    // 订阅所有实体的更新主题
    this.subscribeToAllTopics();
    
    // 触发连接成功回调
    this.triggerConnectedCallbacks();
    
    // 如果之前有数据未同步，可以触发一次初始同步
    if (!this.dataManager._rawData._lastSync) {
      this.dataManager.syncData();
    }
  }
  
  /**
   * 连接错误回调
   */
  handleConnectError(error) {
    console.error('WebSocket连接错误:', error);
    this.connected = false;
    this.triggerErrorCallbacks(error);
    this.scheduleReconnect();
  }
  
  /**
   * 订阅所有实体的更新主题
   */
  subscribeToAllTopics() {
    Object.entries(this.entityTopics).forEach(([entityPlural, topic]) => {
      // 传入单数实体名，避免 DataManager.updateLocalData 拼接双重复数
      const entity = entityPlural.replace(/s$/, '');
      this.subscribeToTopic(topic, entity);
    });
  }
  
  /**
   * 订阅特定主题
   */
  subscribeToTopic(topic, entity) {
    if (!this.stompClient || !this.stompClient.connected) {
      console.warn('Cannot subscribe, STOMP client not connected');
      return;
    }
    
    this.stompClient.subscribe(topic, (message) => {
      this.handleMessage(entity, message);
    }, {
      id: `sub-${entity}`
    });
    
    console.log(`Subscribed to topic: ${topic} for entity: ${entity}`);
  }
  
  /**
   * 处理接收到的消息
   */
  handleMessage(entity, message) {
    try {
      // 解析消息体
      const body = JSON.parse(message.body);
      console.log(`接收到${entity}实体更新:`, body);

      // 兼容不同服务端消息格式：
      // 优先使用 body.entity 或 body.data 作为载荷
      const payload = (body.data !== undefined ? body.data : (body.entity !== undefined ? body.entity : body));

      // 将服务端操作映射到本地期望的操作
      const rawOp = (body.operation || body.action || body.type || '').toLowerCase();
      const opMap = { create: 'add', add: 'add', update: 'update', delete: 'delete', remove: 'delete' };
      const operation = opMap[rawOp] || 'update';

      // 更新本地数据
      this.dataManager.updateLocalData(operation, entity, payload);

      // 同时触发单数与复数的回调，兼容现有代码中不同的监听键
      this.dataManager.triggerCallbacks(operation, entity, payload);
      this.dataManager.triggerCallbacks(operation, `${entity}s`, payload);
    } catch (error) {
      console.error(`处理${entity}实体更新消息失败:`, error);
    }
  }
  
  /**
   * 发送消息到服务器
   */
  send(destination, headers, body) {
    try {
      if (this.connectionType === 'sockjs' && this.stompClient && this.stompClient.connected) {
        this.stompClient.send(destination, headers, JSON.stringify(body));
        return true;
      } else if (this.connectionType === 'native' && this.nativeWebSocket && this.nativeWebSocket.readyState === WebSocket.OPEN) {
        // 对于原生WebSocket，需要构建特定格式的消息
        const message = {
          destination,
          headers: headers || {},
          body
        };
        this.nativeWebSocket.send(JSON.stringify(message));
        return true;
      } else {
        console.warn('Cannot send message, WebSocket not connected');
        return false;
      }
    } catch (error) {
      console.error('Error sending message:', error);
      return false;
    }
  }
  
  /**
   * 断开连接
   */
  disconnect() {
    // 断开SockJS连接
    if (this.stompClient) {
      this.stompClient.disconnect();
      this.stompClient = null;
    }
    
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    
    // 断开原生WebSocket连接
    if (this.nativeWebSocket) {
      this.nativeWebSocket.close();
      this.nativeWebSocket = null;
    }
    
    this.connected = false;
    this.connectionType = null;
    this.triggerDisconnectedCallbacks();
    console.log('WebSocket disconnected');
  }
  
  /**
   * 安排重连
   */
  scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }
    
    this.reconnectAttempts++;
    console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      if (!this.connected && navigator.onLine) {
        this.connect();
      }
    }, this.reconnectDelay);
  }
  
  /**
   * 处理网络在线事件
   */
  handleOnline() {
    console.log('Network is online, attempting to connect WebSocket');
    if (!this.connected) {
      this.connect();
    }
  }
  
  /**
   * 处理网络离线事件
   */
  handleOffline() {
    console.log('Network is offline, WebSocket connection may be affected');
    // 不需要在这里断开连接，让自动重连机制处理
  }
  
  /**
   * 注册连接成功回调
   */
  registerConnectedCallback(callback) {
    this.connectedCallbacks.push(callback);
  }
  
  /**
   * 注册连接断开回调
   */
  registerDisconnectedCallback(callback) {
    this.disconnectedCallbacks.push(callback);
  }
  
  /**
   * 注册错误回调
   */
  registerErrorCallback(callback) {
    this.errorCallbacks.push(callback);
  }
  
  /**
   * 注册消息回调
   */
  registerMessageCallback(callback) {
    this.messageCallbacks.push(callback);
  }
  
  /**
   * 触发连接成功回调
   */
  triggerConnectedCallbacks() {
    this.connectedCallbacks.forEach(callback => {
      try {
        callback();
      } catch (error) {
        console.error('Error in connected callback:', error);
      }
    });
  }
  
  /**
   * 触发连接断开回调
   */
  triggerDisconnectedCallbacks() {
    this.disconnectedCallbacks.forEach(callback => {
      try {
        callback();
      } catch (error) {
        console.error('Error in disconnected callback:', error);
      }
    });
  }
  
  /**
   * 触发错误回调
   */
  triggerErrorCallbacks(error) {
    this.errorCallbacks.forEach(callback => {
      try {
        callback(error);
      } catch (err) {
        console.error('Error in error callback:', err);
      }
    });
  }
  
  /**
   * 触发消息回调
   */
  triggerMessageCallbacks(entity, data) {
    this.messageCallbacks.forEach(callback => {
      try {
        callback(entity, data);
      } catch (error) {
        console.error('Error in message callback:', error);
      }
    });
  }
  
  /**
   * 获取连接状态
   */
  isConnected() {
    return this.connected;
  }
}

export { WebSocketManager };