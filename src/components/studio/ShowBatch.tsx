import { useState } from 'react';
import { parseShows } from '../../utils/pageLayout';
import { useZineStore } from '../../store/useZineStore';

export function ShowBatch() {
  const [text, setText] = useState('');
  const { addShows, pushToast, doc } = useZineStore();
  return (
    <details className="show-batch">
      <summary>批量粘贴场次</summary>
      <p>每行一场，用竖线或表格制表符分列。前三列依次是日期、艺人、场地，还可以加城市和演出名。</p>
      <textarea className="field-textarea" rows={5} value={text} aria-label="批量场次"
        onChange={e => setText(e.target.value)} placeholder={'01/10 | 乐队 A / 乐队 B | 育音堂\n03/02 | 乐队 C | MAO | 北京 | 春季巡演'} />
      <button type="button" className="btn-secondary" disabled={!text.trim()} onClick={() => {
        try {
          const batch = parseShows(text, doc.meta.year);
          addShows(batch);
          setText('');
          pushToast('已添加 ' + batch.length + ' 场演出', 'success');
        } catch (error) {
          pushToast(error instanceof Error ? error.message : '请检查场次格式', 'error');
        }
      }}>追加到现场列表</button>
    </details>
  );
}
