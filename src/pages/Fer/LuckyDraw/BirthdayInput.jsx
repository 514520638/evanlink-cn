/** [POS] 生日年月日滚轮选择。 [INPUT] yyyy-MM-dd 字符串。 [OUTPUT] 本地日期确认回填。 */
import React, { useRef, useState } from 'react';
import DatePicker from 'antd-mobile/es/components/date-picker';

function parseBirthday (value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export default function BirthdayInput ({
    value, onChange, disabled, icon
}) {
    const [open, setOpen] = useState(false);
    const trigger = useRef(null);
    return (
        <>
            <button
                ref={trigger}
                type='button'
                className='lucky-draw__field lucky-draw__birthday'
                disabled={disabled}
                aria-label={`生日，${value || '请选择生日'}`}
                aria-haspopup='dialog'
                aria-expanded={open}
                onClick={() => setOpen(true)}
            >
                <img
                    className='lucky-draw__icon'
                    src={icon}
                    alt=''
                />
                <span className={`lucky-draw__date-value${value ? '' : ' is-empty'}`}>{value || '请输入生日'}</span>
            </button>
            <DatePicker
                visible={open && !disabled}
                title='选择生日'
                precision='day'
                min={new Date(1900, 0, 1)}
                max={new Date()}
                value={parseBirthday(value) || new Date(2000, 0, 1)}
                confirmText='确定'
                cancelText='取消'
                renderLabel={(type, number) => `${number}${{ year: '年', month: '月', day: '日' }[type] || ''}`}
                onClose={() => { setOpen(false); if (trigger.current) trigger.current.focus(); }}
                onConfirm={(date) => {
                    const birthday = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                    onChange(birthday);
                }}
            />
        </>
    );
}
