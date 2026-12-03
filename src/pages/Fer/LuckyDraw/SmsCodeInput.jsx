/**
 * [POS] 分享入口短信验证码输入行。
 * [INPUT] useDemoDraw (POS: 随机回填演示验证码并显示 60 秒倒计时)。
 * [OUTPUT] SmsCodeInput: 验证码输入、获取和重发按钮。
 */
import React from 'react';

export default function SmsCodeInput ({
    value, onChange, onSend, seconds, disabled
}) {
    return (
        <div className='lucky-draw__field lucky-draw__sms-field'>
            <label
                className='lucky-draw__sr-only'
                htmlFor='lucky-sms-code'
            >短信验证码
            </label>
            <input
                id='lucky-sms-code'
                name='verifyCode'
                value={value}
                onChange={event => onChange(event.target.value)}
                placeholder='获取演示验证码'
                inputMode='numeric'
                autoComplete='off'
                disabled={disabled}
            />
            <button
                type='button'
                onClick={onSend}
                disabled={disabled || seconds > 0}
            >
                {seconds > 0 ? `${seconds}秒后可重新获取` : '获取验证码'}
            </button>
        </div>
    );
}
