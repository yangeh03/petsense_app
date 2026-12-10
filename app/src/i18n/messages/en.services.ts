/** 服务与 Hook 分片：src/services、src/hooks、src/stores、src/data 里所有面向用户的文案。 */

export const enServices: Record<string, string> = {
  // ─── src/data/dog-map.ts ───
  未命名道路: 'Unnamed Road',

  // ─── src/hooks/use-agent-chat.ts ───
  这个会话已经不存在了: 'This chat no longer exists',
  '暂时没能取回这个会话的聊天，点这里重试': "Couldn't load this chat. Tap to retry",
  '没能打开会话，点这里重试': "Couldn't open the chat. Tap to retry",
  '暂时没能取回我们的聊天，点这里重试': "Couldn't load our chat. Tap to retry",
  '图片上传失败，请检查网络后重试': 'Upload failed. Check your connection and try again',
  '暂时没能确认送达，原话和图片已保留，可以重试':
    "Couldn't confirm delivery. Your message and photos are kept, so you can retry",
  '暂时没能重新发送，稍后再试': "Couldn't resend. Try again later",
  更早的聊天暂时没取回来: "Couldn't load the earlier messages",

  // ─── src/hooks/use-agent-conversations.ts ───
  '暂时没能取回会话列表，点这里重试': "Couldn't load the chat list. Tap to retry",
  '没能新建会话，请稍后再试': "Couldn't create a chat. Try again later",
  还没登录: 'Not signed in',
  '没能保存新的名字，请稍后再试': "Couldn't save the new name. Try again later",
  这个会话现在还不能删除: "This chat can't be deleted yet",
  '没能删除，请稍后再试': "Couldn't delete. Try again later",

  // ─── src/hooks/use-agent-inbox.ts ───
  暂时读不到收件箱: "Can't read the inbox",
  全部已读失败: "Couldn't mark everything as read",

  // ─── src/hooks/use-inbox-anchor.ts ───
  这条通知的来源暂时打不开: "Can't open the source of this notification yet",

  // ─── src/hooks/use-observations.ts ───
  '部分数据未能更新，已保留最近记录。请重试。':
    "Some data couldn't be updated. The latest records are kept. Please retry.",

  // ─── src/hooks/use-position-map.ts ───
  设备数据不完整或不匹配: 'The device data is incomplete or does not match',
  位置数据格式无效: 'The location data is invalid',
  '位置加载失败，请重试': "Couldn't load the location. Please retry",

  // ─── src/services/agent-change.ts ───
  基线够了再开始跟平时比较: 'Start comparing with its usual range once the baseline is ready',
  先记录绝对事实: 'Record Facts First',
  '先记事实，不做个人比较': 'Record facts first, without personal comparison',
  未选择: 'Not selected',
  高于平时范围: 'Above its usual range',
  低于平时范围: 'Below its usual range',
  在平时范围内: 'Within its usual range',
  时段: 'Time Slot',
  '时段 {slot}': 'Time Slot {slot}',
  平时范围: 'Usual Range',
  '{direction}（覆盖 {minutes} 分钟）': '{direction} (covering {minutes} min)',
  样本: 'Samples',
  '{start} – {end}（{days} 天）': '{start} – {end} ({days} days)',
  基线版本: 'Baseline Version',
  '{version}（第 {revision} 次重算）': '{version} (recalculation {revision})',
  '委托回信（说明未完成）': 'Task Reply (Note Incomplete)',
  '委托回信（未完成评估）': 'Task Reply (No Assessment)',
  '下面的时段结果是按它的个人基线核对出的事实，只针对已观测时段，不代表它的整体状态正常或异常。':
    'The time slots below are facts checked against its personal baseline. They only cover the observed period, and do not mean its overall state is normal or abnormal.',
  '这封回信未完成评估，只包含覆盖与缺口说明，不代表它的状态正常或异常。':
    'This reply has no assessment. It only covers what was observed and what is missing, and does not mean its state is normal or abnormal.',

  // ─── src/services/agent-inbox.ts ───
  设备事实: 'Device Facts',
  到期回信: 'Due Reply',
  学习完成: 'Learning Complete',

  // ─── src/services/api.ts ───
  请求已取消: 'Request canceled',
  '请求失败（{status}）': 'Request failed ({status})',
  请求失败: 'Request failed',

  // ─── src/services/care-labels.ts ───
  提醒中: 'Alerting',
  持续关注: 'Monitoring',
  已恢复: 'Recovered',
  '已关闭@care': 'Closed',

  // ─── src/services/collection.ts ───
  坐下: 'Sitting',
  '趴下 / 休息': 'Lying down / Resting',
  睡觉: 'Sleeping',
  走路: 'Walking',
  跑步: 'Running',
  吃东西: 'Eating',
  打滚: 'Rolling Around',
  上厕所: 'Potty Time',
  跳跃: 'Jumping',
  本地视频保存失败: 'Failed to save the video locally',
  '录像未完整保存，不能标记为上传成功':
    'The recording was not saved completely, so it cannot be marked as uploaded',
  云端视频大小与本地不符: 'The cloud video size does not match the local file',
  '上传失败 {status}': 'Upload failed ({status})',
  分片确认位置错误: 'The chunk offset does not match',

  // ─── src/services/exercise-diary.ts ───
  海报暂时无法下载: "The poster can't be downloaded right now",

  // ─── src/services/form-upload.ts ───
  '上传超时，请检查网络后重试': 'Upload timed out. Check your connection and try again',

  // ─── src/services/gps-view.ts ───
  // 状态码保持稳定中文口径（tracking.tsx 对其中两个做恒等比较），界面用 t(gps.status) 翻译。
  请先绑定项圈: 'Link a collar first',
  '回放模式不显示实时 GPS': 'Live GPS is hidden in replay mode',
  '等待项圈 GPS 数据': 'Waiting for collar GPS data',
  定位时间异常: 'The fix time looks wrong',
  '项圈尚未上报 GPS': 'The collar has not reported GPS yet',
  'GPS 定位已过期': 'The GPS fix has expired',
  'GPS 已定位': 'GPS located',
  '等待项圈更新 GPS': 'Waiting for the collar to update GPS',
  'GPS 已关闭': 'GPS is off',
  'GPS 启动中': 'GPS is starting',
  'GPS 搜星中，请将天线置于开阔处':
    'Searching for GPS satellites. Move the antenna to an open spot',
  'GPS 暂不可用': 'GPS is temporarily unavailable',
  '等待 GPS 定位': 'Waiting for a GPS fix',

  // ─── src/services/map-image.ts ───
  '底图数据不完整或校验失败，请重新加载':
    'The floor plan is incomplete or failed its checksum. Reload it',

  // ─── src/services/map-refresh.ts ───
  地图版本数据不完整或设备不匹配: 'The map version data is incomplete or does not match the device',
  地图版本数据无效: 'The map version data is invalid',
  地图数据不完整或设备不匹配: 'The map data is incomplete or does not match the device',

  // ─── src/services/observation-view.ts ───
  等待更新: 'Waiting for update',
  暂未识别: 'Not recognized yet',
  识别准备中: 'Getting ready',
  坐着: 'Sitting',
  趴着: 'Lying down',
  吠叫: 'Barking',
  嚎叫: 'Howling',
  呜咽: 'Whining',
  其他声音: 'Other sound',
  '0秒': '0 s',
  不足1秒: '<1 s',
  '{seconds}秒': '{seconds} s',
  '{minutes}分钟': '{minutes} min',
  '{hours}小时{minutes}分钟': '{hours} h {minutes} min',

  // ─── src/services/pet-avatar.ts ───
  静止站立: 'Standing Still',
  奔跑: 'Running',
  嗅闻: 'Sniffing',
  进食: 'Eating',

  // ─── src/services/pet-profile.ts ───
  宠物: 'Pet',
  '约 {age} 岁': 'About {age}',
  '{age} 岁': 'Age {age}',
  '保存失败，请稍后重试': 'Failed to save. Please try again later',
  '请输入 1—20 个字符的名字': 'Enter a name with 1–20 characters',
  '品种最多 40 个字符': 'The breed can be at most 40 characters',
  请选择宠物物种: 'Choose a species',
  请重新选择头像照片: 'Choose the avatar photo again',
  '生日格式：2023-09-10 / 2023-09 / 2023，年份需在 1990 年之后':
    'Birthday format: 2023-09-10 / 2023-09 / 2023. The year must be 1990 or later',

  // ─── src/services/petgif.ts ───
  '日记请求失败（{status}）': 'Diary request failed ({status})',
  '生成失败（{status}）': 'Generation failed ({status})',
  生成失败: 'Generation failed',

  // ─── src/services/push.ts ───
  通知服务暂时没有响应: 'The notification service is not responding',
  '当前版本仅在 iOS 支持原生推送，Android 与 Web 请继续使用站内收件箱。':
    'Native push is only supported on iOS in this version. Android and Web keep using the in-app inbox.',
  '登录状态已变化，请重新操作': 'Your session changed. Please try again',
  '暂时读不到通知设置，请稍后重试。站内收件箱照常。':
    "Can't read the notification settings. Try again later. The in-app inbox works as usual.",
  '推送暂未开放（服务端开关关闭）。站内收件箱照常。':
    'Push is not available yet (the server switch is off). The in-app inbox works as usual.',
  '系统通知权限已被拒绝。可在「设置 → 通知」里重新允许。站内收件箱不受影响。':
    'System notification permission was denied. Allow it again in Settings → Notifications. The in-app inbox is not affected.',
  '暂时拿不到系统通知权限，稍后可重试。站内收件箱不受影响。':
    "Can't get system notification permission. Try again later. The in-app inbox is not affected.",
  '暂时拿不到推送凭证，请稍后重试。站内收件箱照常。':
    "Can't get the push token. Try again later. The in-app inbox works as usual.",
  '已开启。关键设备提醒和委托回信会推送到这台设备。':
    'On. Key device alerts and task replies will be pushed to this device.',
  '注册失败，请稍后重试。站内收件箱不受影响。':
    'Registration failed. Try again later. The in-app inbox is not affected.',
  '已关闭。站内收件箱仍然照常。': 'Off. The in-app inbox still works as usual.',
  '推送暂未开放。站内收件箱照常。': 'Push is not available yet. The in-app inbox works as usual.',
  '系统通知已关闭，可在系统设置中允许。站内收件箱照常。':
    'System notifications are off. Allow them in system settings. The in-app inbox works as usual.',
  '未开启。站内收件箱仍然照常。': 'Not on. The in-app inbox still works as usual.',

  // ─── src/services/region-label.ts ───
  区域信息更新中: 'Updating the zone info',
  '上次所在：{region}': 'Last in: {region}',
  '定位已过期，区域待确认': 'The fix expired, so the zone is unconfirmed',
  区域待确认: 'Zone unconfirmed',
  区域边界附近: 'Near a zone boundary',
  未命名区域: 'Unnamed zone',
  '定位质量不足，区域待确认': 'The fix is not accurate enough, so the zone is unconfirmed',
  等待新定位确认区域: 'Waiting for a new fix to confirm the zone',
  尚未设置区域: 'No zones set up yet',

  // ─── src/services/social-publish.ts ───
  '发布失败，请重试': 'Failed to post. Please retry',

  // ─── src/services/sound-view.ts ───
  疑似呜咽: 'Possibly Whining',
  声音未连接: 'Sound not connected',
  声音未更新: 'Sound not updated',
  声音识别准备中: 'Getting the sound model ready',
  声音暂未识别: 'Sound not recognized yet',
  正在吠叫: 'Barking',
  正在嚎叫: 'Howling',

  // ─── 列表分隔符：中文顿号，英文用逗号 + 空格 ───
  '、': ', ',
  '场地底图加载失败，请重试': 'Site map failed to load. Please retry',
  动作待识别: 'Action not recognized yet',
};
