/** 核心分片：Tab 栏、根布局标题、「我的」页与语言切换。含标点或空格的 key 必须加引号，其余交给 prettier。 */

export const enCore: Record<string, string> = {
  // Tab 栏
  今日: 'Today',
  位置: 'Location',
  伙伴: 'Companion',
  社区: 'Community',
  我的: 'Me',

  // 根布局的原生标题栏
  记录: 'Records',
  运动日记: 'Exercise Diary',
  委托簿: 'Tasks',
  室内地图设置: 'Indoor Map Setup',
  遛狗地图: 'Dog Walk Map',
  返回: 'Back',

  // 「我的」页
  '宠物资料加载失败，点击重试': 'Failed to load pet profiles. Tap to retry',
  退出登录: 'Sign Out',
  '确定要退出当前账号吗？': 'Sign out of this account?',
  取消: 'Cancel',
  退出: 'Sign Out',
  '登录 PetSense': 'Sign in to PetSense',
  '登录后可以添加宠物、发帖和别的宠物家长互动':
    'Sign in to add pets, post, and connect with other pet parents',
  '去登录 / 注册': 'Sign In / Sign Up',
  编辑公开资料: 'Edit public profile',
  编辑: 'Edit',
  帖子: 'Posts',
  粉丝: 'Followers',
  关注: 'Following',
  宠物档案: 'Pet Profiles',
  添加宠物: 'Add Pet',
  '管理 {name} 的宠物资料': "Manage {name}'s profile",
  品种未填写: 'Breed not set',
  查看与编辑资料: 'View and edit profile',
  项圈与连接: 'Collar & Connection',
  助手设定: 'Assistant Settings',
  通知推送: 'Push Notifications',
  社区与内容: 'Community & Content',
  互动通知: 'Interactions',
  我的收藏: 'Saved',
  设置: 'Settings',
  语言: 'Language',
  实验与高级: 'Experiments & Advanced',
  录像标注与校准: 'Video Labeling & Calibration',
  '设备诊断（高级）': 'Device Diagnostics (Advanced)',
  演示模式: 'Demo Mode',
  '演示项圈 · 在线': 'Demo Collar · Online',
  '已开启，前往「今日」观看 Marni 的动作': 'On. Go to Today to watch Marni in action',
  用模拟项圈体验动作识别与健康监测:
    'Try action recognition and health monitoring with a simulated collar',
};
