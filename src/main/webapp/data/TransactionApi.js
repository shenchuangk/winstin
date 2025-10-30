/**
 * 事务API - Web版
 * 负责处理所有事务相关的操作
 */
class TransactionApi {
  constructor(dataManager) {
    this.dataManager = dataManager;
    this.baseUrl = dataManager.baseUrl;
  }

  /**
   * 执行事务操作
   * @param {string} endpoint - 事务端点
   * @param {Object} data - 事务数据
   * @returns {Promise} 操作结果
   */
  async execute(endpoint, data) {
    try {
      const response = await fetch(`${this.baseUrl}/app/transactional/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.status !== 200) {
        throw new Error(result.text || 'Transaction failed');
      }

      // 事务成功后刷新数据
      await this.dataManager.syncData();
      
      // 触发事务成功回调
      this.dataManager.triggerCallbacks('transaction_success', endpoint, result.data);
      
      return result.data;
    } catch (error) {
      console.error(`Transaction ${endpoint} failed:`, error);
      
      // 触发事务失败回调
      this.dataManager.triggerCallbacks('transaction_error', endpoint, {
        data,
        error: error.message
      });
      
      throw error;
    }
  }

  /**
   * 库存编辑事务
   * @param {Object} params - 事务参数
   * @param {Number} params.kucunId - 库存ID
   * @param {Number} params.shuliang - 新的库存数量
   * @param {String} params.text - 备注信息
   * @param {Number} params.userId - 用户ID
   * @returns {Promise} 操作结果
   */
  async updateStock(params) {
    return this.execute('kucunbianji', params);
  }

  /**
   * 生产消耗事务
   * @param {Object} params - 生产消耗参数
   * @returns {Promise} 操作结果
   */
  async shengchanXiaohao(params) {
    return this.execute('shengchanXiaohao', params);
  }

  /**
   * 批量更新订单板材事务
   * @param {Object} params - 批量更新参数
   * @returns {Promise} 操作结果
   */
  async batchUpdateDingdanBancai(params) {
    return this.execute('batchUpdateDingdan_bancai', params);
  }

  /**
   * 提交订单板材采购事务
   * @param {Object} params - 提交参数
   * @returns {Promise} 操作结果
   */
  async submitDingdanBancai(params) {
    return this.execute('submitDingdan_bancai', params);
  }

  /**
   * 消耗订单板材事务
   * @param {Object} params - 消耗参数
   * @returns {Promise} 操作结果
   */
  async consumeDingdanBancai(params) {
    return this.execute('consumeDingdan_bancai', params);
  }

  /**
   * 采购订单板材事务
   * @param {Object} params - 采购参数
   * @returns {Promise} 操作结果
   */
  async 采购DingdanBancai(params) {
    return this.execute('采购DingdanBancai', params);
  }

  /**
   * 从库存未分配数量中创建dingdan_bancai记录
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
  async createDingdanBancaiFromUnassigned(params) {
    return this.execute('createDingdanBancaiFromUnassigned', params);
  }

  /**
   * 保存所有数据事务
   * @param {Object} params - 保存参数
   * @returns {Promise} 操作结果
   */
  async saveAll(params) {
    try {
      const response = await fetch(`${this.baseUrl}/app/save-all`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.status !== 200) {
        throw new Error(result.text || 'Save all failed');
      }

      // 保存成功后刷新数据
      await this.dataManager.syncData();
      
      return result.data;
    } catch (error) {
      console.error('Save all failed:', error);
      throw error;
    }
  }
}

export { TransactionApi };