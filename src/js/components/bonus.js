import { elapsedTime, css, flipClock, theme } from 'flipclock';

// Ключи для localStorage
const STORAGE_KEY = 'bonusState';
const TIMER_KEY = 'bonusTimer';
const MINI_KEY = 'bonusIsMini';

// Элементы интерфейса
const bonusBlock = document.querySelector('.bonus');
const startBlock = document.querySelector('.bonus__start');
const startButton = document.querySelector('.bonus__start-btn');
const bodyBlock = document.querySelector('.bonus__body');
const timerParent = document.querySelector('.bonus__timer');
const closeButton = document.querySelector('.bonus__close');

// Переменная для хранения целевого времени таймера
let targetTime = null;
let timerInterval = null;

// Функция сохранения состояния в localStorage
const saveState = () => {
    if (targetTime) {
        localStorage.setItem(TIMER_KEY, targetTime.getTime().toString());
        localStorage.setItem(STORAGE_KEY, 'active');
    }
    if (bonusBlock) {
        localStorage.setItem(MINI_KEY, bonusBlock.classList.contains('is-mini') ? '1' : '0');
    }
};

// Функция очистки данных из localStorage
const clearState = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TIMER_KEY);
    localStorage.removeItem(MINI_KEY);
};

// Функция проверки истечения таймера
const checkTimerExpired = () => {
    if (!targetTime) return false;
    return Date.now() >= targetTime.getTime();
};

// Функция скрытия блока bonus
const hideBonus = () => {
    if (bonusBlock) {
        bonusBlock.style.display = 'none';
    }
    clearState();
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
};

// Функция инициализации таймера
const initTimer = () => {
    if (!timerParent) return;
    
    // Если таймер еще не был запущен, создаем новое целевое время
    if (!targetTime) {
        targetTime = new Date(Date.now() + 30 * 60 * 1000);
        saveState();
    }
    
    // Проверяем, не истек ли таймер
    if (checkTimerExpired()) {
        hideBonus();
        return;
    }
    
    // Очищаем предыдущий таймер, если он был
    timerParent.innerHTML = '';
    
    // Определяем размер шрифта в зависимости от наличия класса is-mini
    const fontSize = bonusBlock && bonusBlock.classList.contains('is-mini') ? '1rem' : '2rem';
    
    // Инициализируем flipClock с обратным отсчетом
    // elapsedTime показывает время до целевой даты (обратный отсчет)
    flipClock({
        parent: timerParent,
        face: elapsedTime({
            to: targetTime,
            format: '[hh]:[mm]:[ss]'
        }),
        theme: theme({
            dividers: ':',
            labels: [['Часов'], ['Минут'], ['Секунд']],
            css: css({
                fontSize: fontSize
            })
        })
    });
    
    // Проверяем истечение таймера каждую секунду
    if (timerInterval) {
        clearInterval(timerInterval);
    }
    timerInterval = setInterval(() => {
        if (checkTimerExpired()) {
            hideBonus();
        }
    }, 1000);
};

// Функция восстановления состояния из localStorage
const restoreState = () => {
    const savedState = localStorage.getItem(STORAGE_KEY);
    const savedTimer = localStorage.getItem(TIMER_KEY);
    const savedMini = localStorage.getItem(MINI_KEY);
    
    if (savedState === 'active' && savedTimer) {
        const savedTime = parseInt(savedTimer, 10);
        targetTime = new Date(savedTime);
        
        // Проверяем, не истек ли таймер
        if (checkTimerExpired()) {
            hideBonus();
            return;
        }
        
        // Скрываем начальный экран
        if (startBlock) {
            startBlock.style.display = 'none';
        }
        
        // Показываем основной блок
        if (bodyBlock) {
            bodyBlock.style.display = 'flex';
        }

        // Восстанавливаем состояние is-mini (если было сохранено)
        if (bonusBlock) {
            if (savedMini === '1') bonusBlock.classList.add('is-mini');
            else bonusBlock.classList.remove('is-mini');
        }
        
        // Активируем таймер
        initTimer();
    }
};

// Восстанавливаем состояние при загрузке страницы
restoreState();

// Обработчик клика на кнопку "Участвовать"
if (startButton && startBlock && bodyBlock) {
    startButton.addEventListener('click', () => {
        // Скрываем начальный экран
        startBlock.style.display = 'none';
        
        // Показываем основной блок
        bodyBlock.style.display = 'flex';
        
        // Активируем таймер
        initTimer();
    });
}

// Обработчик клика на кнопку закрытия
if (closeButton && bonusBlock) {
    closeButton.addEventListener('click', () => {
        // Определяем, на каком экране находится пользователь
        // Проверяем видимость через computed style
        const startBlockVisible = startBlock && 
            window.getComputedStyle(startBlock).display !== 'none';
        const bodyBlockVisible = bodyBlock && 
            window.getComputedStyle(bodyBlock).display !== 'none';
        
        if (startBlockVisible && !bodyBlockVisible) {
            // Если на первом экране - полностью скрываем блок bonus
            hideBonus();
        } else if (bodyBlockVisible) {
            // Если на втором экране - добавляем класс is-mini
            bonusBlock.classList.add('is-mini');
            saveState();
            
            // Пересоздаем таймер с новым размером шрифта
            initTimer();
        }
    });
}

// Если блок свернут (is-mini), то клик по нему разворачивает обратно
if (bonusBlock) {
    bonusBlock.addEventListener('click', (e) => {
        if (!bonusBlock.classList.contains('is-mini')) return;

        // Не разворачиваем, если кликнули по кнопке закрытия (или внутри нее)
        if (e.target && e.target.closest && e.target.closest('.bonus__close')) return;

        bonusBlock.classList.remove('is-mini');
        saveState();
        initTimer(); // перерисуем таймер с обычным fontSize
    });
}

// Копирование промокода
const copyButton = document.querySelector('.bonus__field-btn-copy');
const inputField = document.querySelector('.bonus__field-input');
const infoText = document.querySelector('.bonus__field-info-text');

if (copyButton && inputField && infoText) {
    copyButton.addEventListener('click', async () => {
        // Копируем текст из инпута в буфер обмена без выделения
        try {
            // Используем современный Clipboard API
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(inputField.value);
            } else {
                // Fallback для старых браузеров
                inputField.select();
                document.execCommand('copy');
                inputField.blur(); // Убираем фокус после копирования
            }
            
            // Показываем сообщение о копировании
            infoText.classList.add('is-visible');
            
            // Убираем класс через 3 секунды
            setTimeout(() => {
                infoText.classList.remove('is-visible');
            }, 3000);
        } catch (err) {
            console.error('Ошибка при копировании:', err);
        }
    });
}