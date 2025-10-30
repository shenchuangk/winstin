/**
 * 懒加载器 - Web版 (优化版)
 * 修复了缓存键设计、集合名解析和数组处理问题
 */
class LazyLoader {
  constructor(dataManager) {
    this.dataManager = dataManager;
    // 使用WeakMap避免内存泄漏
    this.proxyCache = new WeakMap();
    
    // 实体名到集合名的映射表
    this.entityToCollectionMap = {
      bancai: 'bancais',
      dingdan: 'dingdans',
      mupi: 'mupis',
      chanpin: 'chanpins',
      kucun: 'kucuns',
      chanpin_zujian: 'chanpin_zujians',
      dingdan_bancai: 'dingdan_bancais',
      zujian: 'zujians',
      caizhi: 'caizhis',
      dingdan_chanpin: 'dingdan_chanpins',
      user: 'users',
      jinhuo: 'jinhuos'
    };
  }

  /**
   * 清除缓存
   */
  clearCache() {
    this.proxyCache = new WeakMap();
  }

  /**
   * 创建数据代理
   * @param {Object} item - 原始数据项
   * @param {string} entityType - 实体类型
   * @returns {Proxy} 代理对象
   */
  createProxy(item, entityType) {
    // 非对象直接返回
    if (!item || typeof item !== 'object') return item;
    
    // 检查是否已有代理
    if (this.proxyCache.has(item)) {
      return this.proxyCache.get(item);
    }

    const proxy = new Proxy(item, {
      get: (target, prop) => {
        // 直接返回基本属性
        if (typeof prop === 'symbol' || 
            prop.startsWith('_') || 
            typeof target[prop] !== 'object') {
          return target[prop];
        }

        const value = target[prop];
        
        // 处理null值
        if (value === null) return null;
        
        // 处理数组关联
        if (Array.isArray(value)) {
          return value.map(relatedItem => 
            this.resolveRelation(relatedItem, prop)
          );
        } 
        // 处理对象关联
        else if (typeof value === 'object') {
          return this.resolveRelation(value, prop);
        }
        
        return value;
      },
      
      set: (target, prop, value) => {
        target[prop] = value;
        return true;
      }
    });

    // 缓存代理对象
    this.proxyCache.set(item, proxy);
    return proxy;
  }

  /**
   * 解析关联对象 
   * @param {Object|string|number} relatedItem - 关联项
   * @param {string} propName - 关联属性名
   * @returns {Object} 解析后的关联对象
   */
  resolveRelation(relatedItem, propName) {
    // 基本类型直接返回
    if (typeof relatedItem !== 'object' || relatedItem === null) {
      return relatedItem;
    }
    
    // 去掉数字后缀 (如 mupi1 → mupi)
    const basePropName = propName.replace(/\d/g, '');
    
    // 获取实体类型
    let entityType;
    
    // 检查是否已在映射表中
    if (this.entityToCollectionMap[basePropName]) {
      entityType = basePropName;
    } else {
      // 尝试从集合名反向查找实体类型
      entityType = Object.keys(this.entityToCollectionMap).find(
        key => this.entityToCollectionMap[key] === basePropName
      ) || basePropName;
    }

    // 获取集合名
    let collectionName;
    
    // 检查映射表中是否有对应的集合名
    if (this.entityToCollectionMap[entityType]) {
      collectionName = this.entityToCollectionMap[entityType];
    } else {
      // 动态处理新的实体类型，默认添加's'后缀
      collectionName = `${entityType}s`;
      // 将新的映射关系添加到映射表中
      this.entityToCollectionMap[entityType] = collectionName;
    }
    
    // 预加载关联实体数据
    this.preloadRelatedEntity(collectionName);
    
    // 获取数据集合
    const collection = this.dataManager._rawData[collectionName];
    if (!collection) return relatedItem;

    // 查找完整对象
    const fullItem = collection.find(item => item?.id === relatedItem?.id);
    if (!fullItem) return relatedItem;

    // 返回代理对象
    return this.createProxy(fullItem, entityType);
  }
  
  /**
   * 预加载关联实体数据
   * @param {string} collectionName - 集合名称
   */
  preloadRelatedEntity(collectionName) {
    // 检查实体状态，如果未加载则触发加载
    if (this.dataManager.entityStatus && 
        this.dataManager.entityStatus[collectionName] && 
        this.dataManager.entityStatus[collectionName].status === 'unloaded') {
      // 异步触发加载，不阻塞当前操作
      this.dataManager.loadEntityData(collectionName);
    }
  }
}

export { LazyLoader };
