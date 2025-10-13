/**
 * 其他弹窗配置
 */

// 订单产品关联弹窗
export const Dingdan_chanpinModalConfig = {
  title: '添加产品到订单',
  config: [
    {
      field: 'chanpin',
      title: '产品',
      type: 'select',
      required: true,
      options: [],
      button: {
        text: '新建产品',
        childModal: 'chanpin-modal'
      }
    },
    {
      field: 'shuliang',
      title: '数量',
      type: 'number',
      required: true,
      min: 1,
      value: 1,
      placeholder: '请输入产品数量'
    }
  ],
  beforeShow: async (dingdanId) => {
    const dataManager = window.parent?.dataManager || window.dataManager;
    if (!dataManager) return {};
    
    const chanpins = dataManager.getChanpins() || [];
    
    return {
      chanpin: {
        options: [
          { value: '', label: '请选择产品' },
          ...chanpins.map(c => ({ value: c.id, label: c.bianhao }))
        ]
      },
      dingdan: dingdanId
    };
  },
  onSubmit: async (formData) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
      
      const processedData = {
        dingdan: { id: parseInt(formData.dingdan) },
        chanpin: { id: parseInt(formData.chanpin) },
        shuliang: parseInt(formData.shuliang)
      };
      
      await dataManager.addEntity('dingdan_chanpin', processedData);
      // 通过自定义事件通知成功
      window.dispatchEvent(new CustomEvent('showAlert', {
        detail: { title: '成功', message: '产品添加成功！' }
      }));
    } catch (error) {
      console.error('产品添加失败:', error);
      // 通过自定义事件通知错误
      window.dispatchEvent(new CustomEvent('showAlert', {
        detail: { title: '错误', message: `产品添加失败: ${error.message}` }
      }));
    }
  }
};

// 产品组件关联弹窗
export const Chanpin_zujianModalConfig = {
  title: '添加组件到产品',
  config: [
    {
      field: 'zujian',
      title: '组件',
      type: 'select',
      required: true,
      options: [],
      button: {
        text: '新建组件',
        childModal: 'zujian-modal'
      }
    },
    {
      field: 'bancai',
      title: '板材',
      type: 'select',
      required: true,
      options: [],
      button: {
        text: '新建板材',
        childModal: 'bancai-modal'
      }
    },
    {
      field: 'one_howmany',
      title: '一张板出多少组件',
      type: 'number',
      required: true,
      min: 0.01,
      step: 0.01,
      value: 1,
      placeholder: '请输入产量'
    }
  ],
  beforeShow: async (chanpinId) => {
    const dataManager = window.parent?.dataManager || window.dataManager;
    if (!dataManager) return {};
    
    const zujians = dataManager.getZujians() || [];
    const bancais = dataManager.getBancais() || [];
    
    return {
      zujian: {
        options: [
          { value: '', label: '请选择组件' },
          ...zujians.map(z => ({ value: z.id, label: z.name }))
        ]
      },
      bancai: {
        options: [
          { value: '', label: '请选择板材' },
          ...bancais.map(b => ({
            value: b.id,
            label: `厚度:${b.houdu}mm ${b.caizhi?.name || ''} ${b.mupi1?.name || ''} ${b.mupi2?.name || ''}`
          }))
        ]
      },
      chanpin: chanpinId
    };
  },
  onSubmit: async (formData) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
      
      const processedData = {
        chanpin: { id: parseInt(formData.chanpin) },
        zujian: { id: parseInt(formData.zujian) },
        bancai: { id: parseInt(formData.bancai) },
        one_howmany: parseFloat(formData.one_howmany)
      };
      
    return  await dataManager.addEntity('chanpin_zujian', processedData);
      // 通过自定义事件通知成功
     
    } catch (error) {
      console.error('组件添加失败:', error);
      alert(error)
     return false;
    }
  }
};

// 库存管理弹窗
export const kucunModalConfig = {
  title: '库存管理',
  config: [
    {
      field: 'bancai',
      title: '板材',
      type: 'select',
      required: true,
      options: []
    },
    {
      field: 'shuliang',
      title: '库存数量',
      type: 'number',
      required: true,
      min: 0,
      step: 0.01,
      placeholder: '请输入库存数量'
    }
  ],
  beforeShow: async () => {
    const dataManager = window.parent?.dataManager || window.dataManager;
    if (!dataManager) return {};
    
    const bancais = dataManager.getBancais() || [];
    
    return {
      bancai: {
        options: [
          { value: '', label: '请选择板材' },
          ...bancais.map(b => ({
            value: b.id,
            label: `厚度:${b.houdu}mm ${b.caizhi?.name || ''} ${b.mupi1?.name || ''} ${b.mupi2?.name || ''}`
          }))
        ]
      }
    };
  },
  onSubmit: async (formData) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
      
      const processedData = {
        bancai: { id: parseInt(formData.bancai) },
        shuliang: parseFloat(formData.shuliang)
      };
      
      await dataManager.addEntity('kucun', processedData);
      // 通过自定义事件通知成功
      window.dispatchEvent(new CustomEvent('showAlert', {
        detail: { title: '成功', message: '库存记录创建成功！' }
      }));
    } catch (error) {
      console.error('库存记录创建失败:', error);
      // 通过自定义事件通知错误
      window.dispatchEvent(new CustomEvent('showAlert', {
        detail: { title: '错误', message: `库存记录创建失败: ${error.message}` }
      }));
    }
  }
};