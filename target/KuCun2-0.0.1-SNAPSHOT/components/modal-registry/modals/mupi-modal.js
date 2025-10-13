/**
 * 木皮弹窗配置
 */
export const mupiModalConfig = {
  title: '木皮管理',
  config: [
    {
      field: 'name',
      title: '木皮名称',
      type: 'text',
      required: true,
      placeholder: '请输入木皮名称'
    },
    {
      field: 'you',
      title: '是否有油漆',
      type: 'checkbox',
      value: false
    }
  ],
  onSubmit: async (formData) => {
    try {
      const dataManager = window.parent?.dataManager || window.dataManager;
      if (!dataManager) {
        throw new Error('数据管理器未初始化');
      }
      
      await dataManager.addEntity('mupi', formData);
      alert('木皮创建成功！');
    } catch (error) {
      console.error('木皮创建失败:', error);
      alert(`木皮创建失败: ${error.message}`);
    }
  }
};