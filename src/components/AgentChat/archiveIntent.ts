/** 仅用户消息里的明确保存动作可以创建待确认档案，附件内容不参与意图判断。 */
export function wantsArchive(message: string) {
  if (/(?:不用|不必|不要|不用帮我|别|不需要|暂不|先不).{0,6}(?:记住|保存|归档|记录|存入)/.test(message)) return false
  return /^(?:请|帮我|请帮我)?\s*(?:记住|保存|归档|记录一下|记录下来|存入档案)/.test(message.trim())
    || /(?:把|将).{0,40}(?:存入|保存到|加入)(?:我的)?(?:个人档案|知识库)/.test(message)
}

export function archiveFields(message:string,filename:string) {
  const date='(\\d{4})[年./-](\\d{1,2})[月./-](\\d{1,2})日?'
  function findDate(label:string){
    const after=message.match(new RegExp('(?:'+label+')[:：为是从\\s]*'+date))
    const before=message.match(new RegExp(date+'\\s*(?:'+label+')'))
    const m=after||before
    return m?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):''
  }
  const title=message.replace(/^(?:请帮我|请|帮我)?\s*(?:记住|保存|归档|记录一下|记录下来)[:：，,\s]*(?:这是|这份是)?/,'').split(/[，,。；;\n]/)[0].trim()
  return {title:title.slice(0,200)||filename,note:message.slice(0,20000),
    category:/保险|保单|险种/.test(message+filename)?'保险':/合同|协议/.test(message+filename)?'合同':/毕业|证书|学历/.test(message+filename)?'证书':'其他',
    effective_on:findDate('生效日期|生效|起保'),expires_on:findDate('过期日期|到期日期|到期|过期|截止'),
    insurer:message.match(/(?:^|[^被投])保险人[:：为是\s]*([^，,。；;\n]{1,100})/)?.[1]?.trim()||''}
}
