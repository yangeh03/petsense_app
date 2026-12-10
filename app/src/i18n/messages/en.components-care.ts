/**
 * 组件分片（照护与提醒）：src/components/alerts、observations、dashboard、pets、live 与 device-card。
 * key 一律加引号（含全角标点的中文不是合法标识符）；纯静态对象，不 import、不用模板字符串。
 *
 * `@语境` 后缀用于「与别的分片共用同一段中文、避免译法冲突」：
 * 中文模式会自动去掉 `@` 之后的部分。
 */

export const enComponentsCare: Record<string, string> = {
  // ── 通知中心（src/components/alerts/notification-center.tsx）──
  通知: 'Notifications',
  关闭通知中心: 'Close Notifications',
  打开收件箱: 'Open Inbox',
  全部: 'See All',
  暂时没有新通知: 'No new notifications right now',
  需要关注: 'Needs Attention',
  留意: 'Watch',
  提示: 'Info',
  '{severity} · 已持续 {duration}{state}': '{severity} · ongoing for {duration}{state}',
  ' · 已折叠': ' · Collapsed',
  ' · 点击折叠': ' · Tap to dismiss',

  // ── 今日预览卡与铃铛（src/components/alerts/*）──
  '未读通知 {title}': 'Unread notification: {title}',
  点开查看详情: 'Tap to see details',
  通知中心: 'Notifications',

  // ── 健康趋势（src/components/observations/trend-panel.tsx）──
  健康趋势: 'Health Trends',
  '24小时': '24 Hours',
  '7天': '7 Days',
  '30天': '30 Days',
  '{metric}历史均值，缺失时段断开': '{metric} historical average, with gaps where data is missing',
  '正在加载趋势…': 'Loading trends…',
  这个时段还没有有效读数: 'No valid readings in this range yet',
  上一时段: 'Previous Period',
  '‹ 上一时段': '‹ Previous Period',
  下一时段: 'Next Period',
  '下一时段 ›': 'Next Period ›',
  没有有效读数: 'No valid reading',
  '该时段均值 · {count}个有效读数': 'Average for this period · {count} valid readings',
  平均: 'Average',
  最低: 'Lowest',
  最高: 'Highest',
  小时均值: 'Hourly Average',
  日均值: 'Daily Average',
  ' · {count}个有效读数': ' · {count} valid readings',

  // ── 声音时间轴（src/components/observations/sound-timeline.tsx）──
  暂无声音记录: 'No sound records yet',
  '记录时间 {start}—{end}': 'Recorded {start}—{end}',
  更多记录: 'More Records',

  // ── 设备状态卡（src/components/dashboard/device-status-card.tsx）──
  '档案已建立 · 下一步绑定项圈': 'Profile created · Next, link a collar',
  '输入项圈编码，让健康数据和它的档案关联起来。':
    'Enter the collar code to link its health data to the profile.',
  '已绑定 · 等待项圈上线': 'Collar linked · Waiting for it to come online',
  '给项圈开机并确认已联网。收到数据后，这里会自动更新。':
    'Turn on the collar and confirm it is online. This updates as soon as data arrives.',
  项圈暂未在线: 'Collar not online',
  '请确认项圈电量和网络。下方的历史趋势仍可查看。':
    'Check the collar battery and connection. Historical trends below are still available.',
  '项圈在线 · 等待有效采样': 'Collar online · Waiting for a valid sample',
  '请确认传感器贴合，保持佩戴。暂未测到的体征显示为 --。':
    'Make sure the sensor fits snugly and stays on. Vitals not measured yet show as --.',
  '项圈在线 · 最近一次采样': 'Collar online · Most recent sample',
  '下方为最近记录，实时连接恢复后会持续更新。':
    'The latest reading is below. It keeps updating once the live connection is back.',
  正在接收实时数据: 'Receiving live data',
  '心率、血氧和体温来自已绑定的项圈。':
    'Heart rate, blood oxygen, and body temperature come from the linked collar.',
  尚未收到设备数据: 'No device data yet',
  ' · 电量 {battery}%': ' · Battery {battery}%',

  // ── 今日活动卡（src/components/dashboard/activity-card.tsx）──
  查看完整健康记录: 'View Full Health Records',
  今日记录: 'Today’s Records',
  '已观测{duration}': 'Observed {duration}',
  '今日活动时间轴：走动、静止与无数据时段分布':
    'Today’s activity timeline: walking, stillness, and periods without data',
  '占已观测 {share}%': '{share}% of observed time',
  '不足已观测 1%': 'Less than 1% of observed time',
  '按项圈动作识别估算，仅统计项圈在线且识别有效的时段。':
    'Estimated from the collar action recognition, counting only the periods when the collar was online and the reading was valid.',
  '查看健康趋势与声音记录 ›': 'View health trends and sound records ›',

  // ── 运动日记入口（src/components/dashboard/exercise-diary-entry.tsx）──
  '暂时无法提交，请再试一次': 'Cannot submit right now. Please try again',
  查看今日运动日记: 'View Today’s Exercise Diary',
  查看日记生成结果: 'View Diary Result',
  查看日记进度: 'View Diary Progress',
  '生成今日 AI 运动日记': 'Generate Today’s AI Exercise Diary',
  添加宠物照片后生成日记: 'Add a pet photo to generate a diary',
  '正在提交…': 'Submitting…',
  '照片和运动数据将发送给 PetGIF 生成海报，素材链接可公开访问。':
    'The photo and activity data are sent to PetGIF to generate the poster, and the asset link is publicly accessible.',
  查看以往日记: 'View Past Diaries',

  // ── 实时状态条（src/components/dashboard/pet-status-strip.tsx）──
  '项圈在线{battery}': 'Collar Online{battery}',
  '项圈状态：{status}': 'Collar status: {status}',
  '{status}，查看声音诊断': '{status}, view sound diagnostics',

  // ── 宠物形象（src/components/dashboard/pet-hero.tsx）──
  '识别准备中@action': 'Getting ready',
  暂未识别动作: 'Action not recognized yet',
  '动作预览 · ': 'Action preview · ',
  ' · 吠叫': ' · Barking',
  '{label}动画': '{label} animation',
  '，轻点切换预设动作，长按编辑宠物档案':
    ', tap to switch preset actions, long press to edit the pet profile',
  '，轻点播放互动动画，长按编辑宠物档案':
    ', tap to play the interaction animation, long press to edit the pet profile',
  '，长按编辑宠物档案': ', long press to edit the pet profile',
  '{name}的{media}{hint}': '{name}’s {media}{hint}',
  '轻点它，跟它互动': 'Tap it to interact',
  重试宠物形象: 'Retry Pet Avatar',
  重试形象: 'Retry Avatar',

  // ── AI 角色卡（src/components/dashboard/character-card-modal.tsx）──
  生成任务创建失败: 'Could not create the generation job',
  请稍后重试: 'Please try again later',
  设置失败: 'Could not set the avatar',
  'AI 角色卡 · {name}': 'AI Character Card · {name}',
  '上传一张{name}的清晰照片，AI 会生成专属数字形象与角色卡':
    'Upload a clear photo of {name}, and AI will create a digital avatar and character card',
  角色卡已生成: 'Character Card Ready',
  开始生成: 'Start Generating',
  选择宠物照片: 'Choose a Pet Photo',
  'AI 生成中（约 1–2 分钟）…': 'Generating with AI (about 1–2 min)…',
  '设为 {name} 的形象': 'Set as {name}’s avatar',

  // ── 健康体征卡（src/components/dashboard/vitals-card.tsx）──
  健康体征: 'Vitals',
  收起说明: 'Hide Notes',
  测量说明: 'Measurement Notes',
  '项圈在线，传感器暂未读到有效读数，请检查佩戴贴合。':
    'The collar is online, but the sensor has not read a valid value yet. Check that it fits snugly.',
  '{label}近期趋势，{count} 个数据点': '{label} recent trend, {count} data points',
  今日暂无统计: 'No stats for today yet',
  '温度读数偏高，请先核对佩戴和传感器状态。':
    'The temperature reading is high. Check the fit and the sensor first.',
  '环境 {value}℃': 'Ambient {value}°C',
  '数值下方为今日最小–最大区间；温度来自项圈传感器，不等同于体温。趋势线在实时在线时显示最近读数，离线时显示当日小时均值。':
    'Below each value is today’s min–max range. The temperature comes from the collar sensor and is not the same as body temperature. The trend line shows the latest readings while live, and hourly averages for the day when offline.',
  '查看项圈状态 ›': 'View Collar Status ›',

  // ── 我的项圈（src/components/device-card.tsx）──
  '设备信息加载失败，请重试': 'Failed to load device info. Please retry',
  解绑项圈: 'Unbind Collar',
  '解绑后将停止接收这只项圈的数据，宠物档案会保留。':
    'After unbinding, data from this collar stops coming in. The pet profile is kept.',
  解绑: 'Unbind',
  解绑失败: 'Unbind Failed',
  我的项圈: 'My Collar',
  '● 在线': '● Online',
  '○ 暂未在线': '○ Not online yet',
  '正在守护 {petName}': 'Guarding {petName}',
  '已认领，继续建立宠物档案完成关联': 'Claimed. Create a pet profile to finish the link',
  继续设置: 'Continue Setup',
  '建立宠物档案，再输入项圈编码。完成后可在首页查看数据。':
    'Create a pet profile, then enter the collar code. You can see the data on the home tab afterward.',
  设置宠物与项圈: 'Set Up Pet and Collar',

  // ── 宠物档案表单（src/components/pets/pet-profile-form.tsx）──
  宠物头像: 'Pet Avatar',
  '正在选择…': 'Selecting…',
  选择照片: 'Choose Photo',
  'JPG、PNG 或 WebP，最大 10MB': 'JPG, PNG, or WebP, up to 10 MB',
  恢复已保存头像: 'Restore Saved Avatar',
  或使用默认头像: 'Or use a default avatar',
  '使用默认头像 {emoji}': 'Use default avatar {emoji}',
  '默认头像会替换照片；首页已有的数字形象仍可能展示。修改会在保存后生效。':
    'A default avatar replaces the photo; the digital avatar on the home tab may still show. Changes apply after you save.',
  '（选填）': '(optional)',
  宠物品种: 'Pet Breed',
  '例如：中华田园犬': 'e.g. Chinese rural dog',
  宠物生日: 'Pet Birthday',
  '只知道大概也没关系：填到年或月即可，展示为「约 N 岁」，之后可以随时补精确日期。':
    'An estimate is fine: fill in the year or month and it shows as "About N years old". You can add the exact date later.',

  // ── 首页动画形象（src/components/pets/avatar-template-picker.tsx）──
  '动画目录暂时无法加载，已有选择会保留。':
    'The animation catalog could not load. Your current selection is kept.',
  首页动画形象: 'Home Tab Avatar',
  '预设只改变首页动作动画，不会替换宠物照片或个人数字形象。':
    'Presets only change the action animation on the home tab. They do not replace the pet photo or the personal digital avatar.',
  '正在加载动画目录…': 'Loading the animation catalog…',
  不使用预设: 'No Preset',
  '选择{name}动画': 'Select the {name} animation',
  已选择: 'Selected',

  // ── 实时曲线（src/components/live/line-chart.tsx）──
  '等待数据…': 'Waiting for data…',
  '最近 {count} 个采样点': 'Latest {count} samples',
  '汪！': 'Woof!',
};
