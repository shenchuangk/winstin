/**
 * 产品弹窗配置
 */
export const ModalConfig = {
  title: '添加产品',
  dingdanId: 0,
  config: [
    {
      field: 'chanpin',
      title: '产品',
      type: 'text',
      required: true,
      placeholder: '产品',
    },
    
  ],
  onSubmit: async (formData) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
       console.log(formData);
       formData.chanpin = JSON.parse(formData.chanpin);

      console.log(formData);
      return await dataManager.addEntity('dingdan_chanpin', formData);
     
    } catch (error) {
      console.error('产品创建失败:', error);
        return null;
    }
  }
};