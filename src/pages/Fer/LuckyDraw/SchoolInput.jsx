/**
 * [POS] 目标学校自动补全，展示本地候选并支持自由输入。
 * [INPUT] demo-data::findSchools (POS: 本地学校列表)、父页面 (POS: 保存学校名称)。
 * [OUTPUT] SchoolInput: 学校建议与键盘选择。
 */
import React, { useState } from 'react';
import { findSchools } from './demo-data';

export default function SchoolInput ({
    value, onChange, disabled, icon
}) {
    const [open, setOpen] = useState(false);
    const [composing, setComposing] = useState(false);
    const [active, setActive] = useState(-1);
    const options = findSchools(value);
    const expanded = open && !disabled && !composing && Boolean(value.trim());

    const select = school => {
        onChange(school);
        setOpen(false);
        setActive(-1);
    };

    const change = event => {
        onChange(event.target.value);
        setActive(-1);
        setOpen(true);
    };

    const keyDown = (event) => {
        if (composing || event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') setOpen(false);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            if (options.length) {
                const next = event.key === 'ArrowDown' ? (active + 1) % options.length : (active <= 0 ? options.length - 1 : active - 1);
                setActive(next);
                const optionElement = document.getElementById(`lucky-school-option-${next}`);
                if (optionElement) optionElement.scrollIntoView({ block: 'nearest' });
            }
        }
        if (event.key === 'Enter' && expanded) {
            event.preventDefault();
            if (active >= 0 && options[active]) select(options[active]);
        }
    };

    return (
        <div
            className='lucky-draw__field lucky-draw__field--school'
            onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
        >
            <img
                className='lucky-draw__icon'
                src={icon}
                alt=''
            />
            <label
                className='lucky-draw__sr-only'
                htmlFor='lucky-school-input'
            >目标学校
            </label>
            <input
                id='lucky-school-input'
                name='school'
                role='combobox'
                aria-autocomplete='list'
                aria-expanded={expanded}
                aria-controls='lucky-school-options'
                aria-activedescendant={expanded && active >= 0 ? `lucky-school-option-${active}` : undefined}
                placeholder='请输入目标学校'
                autoComplete='off'
                maxLength={80}
                value={value}
                disabled={disabled}
                onChange={change}
                onFocus={() => setOpen(true)}
                onKeyDown={keyDown}
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={() => setComposing(false)}
            />
            {expanded && (
                <div className='lucky-draw__school-dropdown'>
                    <div
                        id='lucky-school-options'
                        role='listbox'
                        aria-label='匹配学校'
                    >
                        {options.map((school, index) => (
                            <button
                                type='button'
                                role='option'
                                id={`lucky-school-option-${index}`}
                                key={school}
                                tabIndex={-1}
                                aria-selected={active === index}
                                onMouseDown={event => event.preventDefault()}
                                onClick={() => select(school)}
                            >
                                {school}
                            </button>
                        ))}
                    </div>
                    {!options.length && <div className='lucky-draw__school-status' role='status'>可直接使用输入的学校名称</div>}
                </div>
            )}
        </div>
    );
}
