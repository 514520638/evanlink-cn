import { useEffect } from 'react';

import mobileStyles from 'antd-mobile/es/global/global.css?inline';

// The mobile library styles body and links globally. Apply its reset only on demo routes.
export default function useDemoPage(title) {
    useEffect(() => {
        const previous = document.title;
        const style = document.createElement('style');
        style.textContent = mobileStyles;
        document.head.appendChild(style);
        document.title = title;
        return () => {
            style.remove();
            document.title = previous;
        };
    }, [title]);
}
