const { Telegraf, Markup } = require('telegraf');
const fs = require('fs');

const BOT_TOKEN = '8883304724:AAE17NA4DIoz-4v4GmH9L_x0EiXKO1w4IY8';
const OWNER_USERNAME = 'plaki_men';
const WATERMARK = `\n\nСоздатель: ТТМ\nюсернейм: @${OWNER_USERNAME}`;
const DATA_FILE = 'data.json';

const bot = new Telegraf(BOT_TOKEN);

// Загрузка данных из файла
function loadFromFile() {
    if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        return JSON.parse(raw);
    }
    return {
        owner: null,
        helpers: [],
        shopData: {
            'Smoking Shop': {
                'Расходники': { text: 'Расходники Smoking Shop:\n- Койлы\n- Ваты\n- Стекла', photos: [] },
                'Жидкости': { text: 'Жидкости:\n- Red Astoria\n- Tropical Menthol', photos: [] },
                'Под Устройства': { text: 'Устройства:\n- GeekVape Aegis Boost Plus', photos: [] },
                'HQD': { text: 'HQD:\n- HQD Cuvie Plus', photos: [] }
            },
            'ПРО Табак': { 'Расходники': { text: 'Пока нет данных.', photos: [] }, 'Жидкости': { text: 'Пока нет данных.', photos: [] }, 'Под Устройства': { text: 'Пока нет данных.', photos: [] }, 'HQD': { text: 'Пока нет данных.', photos: [] } },
            'Табачный рай': { 'Расходники': { text: 'Пока нет данных.', photos: [] }, 'Жидкости': { text: 'Пока нет данных.', photos: [] }, 'Под Устройства': { text: 'Пока нет данных.', photos: [] }, 'HQD': { text: 'Пока нет данных.', photos: [] } },
            'Табачный Рай(новый)': { 'Расходники': { text: 'Пока нет данных.', photos: [] }, 'Жидкости': { text: 'Пока нет данных.', photos: [] }, 'Под Устройства': { text: 'Пока нет данных.', photos: [] }, 'HQD': { text: 'Пока нет данных.', photos: [] } },
            'Дым&Пар': { 'Расходники': { text: 'Пока нет данных.', photos: [] }, 'Жидкости': { text: 'Пока нет данных.', photos: [] }, 'Под Устройства': { text: 'Пока нет данных.', photos: [] }, 'HQD': { text: 'Пока нет данных.', photos: [] } }
        },
        stats: {
            users: [],
            totalRequests: 0,
            actionsLog: []
        }
    };
}

// Сохранение данных в файл
function saveToFile(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

let db = loadFromFile();

let owner = db.owner;
let helpers = new Set(db.helpers);
let shopData = db.shopData;
let stats = db.stats;
const userStates = {};

// Сохранение при завершении работы
process.once('SIGINT', () => {
    saveToFile({
        owner,
        helpers: [...helpers],
        shopData,
        stats
    });
    console.log('Данные сохранены.');
    process.exit();
});
process.once('SIGTERM', () => {
    saveToFile({
        owner,
        helpers: [...helpers],
        shopData,
        stats
    });
    console.log('Данные сохранены.');
    process.exit();
});

const isAdmin = (ctx) => ctx.from.id === owner;
const isHelper = (ctx) => helpers.has(ctx.from.id) || isAdmin(ctx);

function logAction(ctx, action, details = '') {
    const entry = {
        user_id: ctx.from.id,
        username: ctx.from.username || 'unknown',
        action,
        timestamp: new Date().toISOString(),
        details
    };
    stats.actionsLog.push(entry);
}

function mainMenu() {
    return Markup.keyboard([
        ['Smoking Shop', 'ПРО Табак'],
        ['Табачный рай', 'Табачный Рай(новый)'],
        ['Дым&Пар']
    ]).resize();
}

function shopSubMenu(shopName) {
    return Markup.inlineKeyboard([
        [{ text: 'Расходники', callback_data: `category_${shopName}_Расходники` }],        [{ text: 'Жидкости', callback_data: `category_${shopName}_Жидкости` }],
        [{ text: 'Под Устройства', callback_data: `category_${shopName}_Под Устройства` }],
        [{ text: 'HQD', callback_data: `category_${shopName}_HQD` }],
        ...(isHelper(ctx) ? [{ text: 'Изменить', callback_data: `edit_${shopName}` }] : []),
        [{ text: 'Главное меню', callback_data: 'main_menu' }]
    ]);
}

bot.start((ctx) => {
    if (!stats.users.includes(ctx.from.id)) {
        stats.users.push(ctx.from.id);
    }
    stats.totalRequests++;
    ctx.reply(
        'Здравствуйте, это список Табачных Магазинов и их цен города Гагарин.' + WATERMARK,
        mainMenu()
    );
});

bot.command('gagarinstalker', (ctx) => {
    if (!owner) {
        owner = ctx.from.id;
        ctx.reply('✅ Вы стали владельцем бота.');
        saveToFile({ owner, helpers: [...helpers], shopData, stats });
    } else if (ctx.from.id === owner) {
        ctx.reply('✅ Вы уже владелец.');
    } else {
        ctx.reply('❌ Только владелец может использовать эту команду.');
    }
});

bot.command('addhelper', (ctx) => {
    if (!isAdmin(ctx)) {
        ctx.reply('❌ Только владелец может использовать эту команду.');
        return;
    }
    const userId = parseInt(ctx.message.text.split(' ')[1]);
    if (isNaN(userId)) {
        ctx.reply('❌ Укажите ID пользователя: /addhelper 123456789');
        return;
    }
    helpers.add(userId);
    saveToFile({ owner, helpers: [...helpers], shopData, stats });
    ctx.reply(`✅ Пользователь ${userId} добавлен как хелпер.`);
    logAction(ctx, '/addhelper', `added ${userId}`);
});

bot.command('delhelper', (ctx) => {
    if (!isAdmin(ctx)) {
        ctx.reply('❌ Только владелец может использовать эту команду.');        return;
    }
    const userId = parseInt(ctx.message.text.split(' ')[1]);
    if (isNaN(userId)) {
        ctx.reply('❌ Укажите ID пользователя: /delhelper 123456789');
        return;
    }
    helpers.delete(userId);
    saveToFile({ owner, helpers: [...helpers], shopData, stats });
    ctx.reply(`✅ Пользователь ${userId} удален из хелперов.`);
    logAction(ctx, '/delhelper', `removed ${userId}`);
});

bot.command('adminlist', (ctx) => {
    if (!isAdmin(ctx)) {
        ctx.reply('❌ Только владелец может использовать эту команду.');
        return;
    }
    const list = [...helpers].map(id => `- ${id}`).join('\n');
    ctx.reply(`📋 Список хелперов:\n${list || 'Нет хелперов'}`);
    logAction(ctx, '/adminlist');
});

bot.command('help', (ctx) => {
    stats.totalRequests++;
    const helpText = `
🔧 Доступные команды:
- /start — перезапуск бота
- /help — показать это сообщение
- /gagarinstalker — стать владельцем
- /stats — общая статистика
- /helpers_stats — статистика хелперов
- /my_stats — ваша активность

🛠 Команды владельца:
- /addhelper [id] — добавить хелпера
- /delhelper [id] — удалить хелпера
- /adminlist — список хелперов
- /setitem [магазин] [категория] [описание]
- /addphoto [магазин] [категория] (прикрепить фото)
- /delitem [магазин] [категория] [описание]
- /clearshop [магазин]
- /backupdata
- /restoredata
- /listshops
- /resetowner
- /broadcast [сообщение]
- /stats

💡 Возможности владельца:- Редактировать товары и категории
- Прикреплять до 5 фото в каждую категорию
- Отправлять рассылки
- Просматривать статистику
- Восстанавливать/сохранять данные
`;
    ctx.reply(helpText);
});

bot.command('stats', (ctx) => {
    if (!isAdmin(ctx)) {
        ctx.reply('❌ Только владелец может использовать эту команду.');
        return;
    }
    const statText = `
📊 Статистика бота:
- Всего пользователей: ${stats.users.length}
- Всего запросов: ${stats.totalRequests}
- Всего магазинов: ${Object.keys(shopData).length}
- Всего хелперов: ${helpers.size}
- Всего действий: ${stats.actionsLog.length}
`;
    ctx.reply(statText);
    logAction(ctx, '/stats');
});

bot.command('helpers_stats', (ctx) => {
    if (!isAdmin(ctx)) {
        ctx.reply('❌ Только владелец может использовать эту команду.');
        return;
    }
    const helperActions = stats.actionsLog.filter(log => helpers.has(log.user_id));
    const grouped = {};
    helperActions.forEach(log => {
        if (!grouped[log.user_id]) grouped[log.user_id] = [];
        grouped[log.user_id].push(log);
    });

    let result = '📈 Статистика хелперов:\n';
    for (const [id, logs] of Object.entries(grouped)) {
        result += `\n👤 ID: ${id}\n`;
        result += `- Всего действий: ${logs.length}\n`;
        const actionsCount = {};
        logs.forEach(log => {
            actionsCount[log.action] = (actionsCount[log.action] || 0) + 1;
        });
        for (const [action, count] of Object.entries(actionsCount)) {
            result += `  - ${action}: ${count}\n`;
        }
    }
    ctx.reply(result || 'Нет действий от хелперов.');
    logAction(ctx, '/helpers_stats');
});

bot.command('my_stats', (ctx) => {
    stats.totalRequests++;
    const userLogs = stats.actionsLog.filter(log => log.user_id === ctx.from.id);
    const actionCounts = {};
    userLogs.forEach(log => {
        actionCounts[log.action] = (actionCounts[log.action] || 0) + 1;
    });

    let result = `📊 Ваша статистика:\n`;
    result += `- Всего действий: ${userLogs.length}\n`;
    for (const [action, count] of Object.entries(actionCounts)) {
        result += `  - ${action}: ${count}\n`;
    }

    ctx.reply(result || 'Вы пока ничего не делали.');
    logAction(ctx, '/my_stats');
});

bot.hears(['Smoking Shop', 'ПРО Табак', 'Табачный рай', 'Табачный Рай(новый)', 'Дым&Пар'], (ctx) => {
    stats.totalRequests++;
    const shopName = ctx.message.text;
    ctx.reply(`Вы выбрали: ${shopName}\nВыберите что вас интересует:` + WATERMARK, shopSubMenu(shopName));
});

bot.action(/^category_/, (ctx) => {
    stats.totalRequests++;
    const match = ctx.callbackQuery.data.match(/^category_(.+)_(.+)$/);
    if (!match) return;
    const [, shopName, category] = match;
    const data = shopData[shopName][category] || { text: 'Нет данных.', photos: [] };

    let msg = data.text || 'Нет данных.';
    if (data.photos.length > 0) {
        data.photos.forEach(photo => {
            ctx.replyWithPhoto({ source: photo });
        });
    }
    ctx.editMessageText(msg + WATERMARK, {
        reply_markup: {
            inline_keyboard: [
                [{ text: 'Главное меню', callback_data: 'main_menu' }]
            ]
        }
    }).catch(() => {});
});
bot.action('main_menu', (ctx) => {
    ctx.editMessageText(
        'Здравствуйте, это список Табачных Магазинов и их цен города Гагарин.' + WATERMARK,
        mainMenu()
    ).catch(() => {});
});

bot.action(/^edit_/, (ctx) => {
    const shopName = ctx.callbackQuery.data.replace('edit_', '');
    if (isHelper(ctx)) {
        userStates[ctx.from.id] = { mode: 'waiting_shop_category', shopName };
        ctx.editMessageText('Введите название категории (например: Расходники):');
        logAction(ctx, 'opened_edit_mode', shopName);
    } else {
        ctx.answerCbQuery('❌ Только хелпер или владелец могут редактировать.');
    }
});

bot.command('setitem', (ctx) => {
    if (!isHelper(ctx)) {
        ctx.reply('❌ Только хелпер или владелец могут использовать эту команду.');
        return;
    }
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length < 3) {
        ctx.reply('/setitem [магазин] [категория] [описание]');
        return;
    }
    const shopName = args[0];
    const category = args[1];
    const description = args.slice(2).join(' ');

    if (!shopData[shopName]) shopData[shopName] = {};
    if (!shopData[shopName][category]) shopData[shopName][category] = { text: '', photos: [] };

    shopData[shopName][category].text = description;
    saveToFile({ owner, helpers: [...helpers], shopData, stats });
    ctx.reply(`✅ Товар обновлён в магазине "${shopName}", категория "${category}".`);
    logAction(ctx, '/setitem', `${shopName}/${category}`);
});

bot.command('addphoto', (ctx) => {
    if (!isHelper(ctx)) {
        ctx.reply('❌ Только хелпер или владелец могут использовать эту команду.');
        return;
    }
    const args = ctx.message.text.split(' ');
    if (args.length < 3) {
        ctx.reply('/addphoto [магазин] [категория]');        return;
    }
    const shopName = args[1];
    const category = args[2];

    if (!ctx.message.photo) {
        ctx.reply('❌ Прикрепите фото.');
        return;
    }

    const fileID = ctx.message.photo.slice(-1)[0].file_id;

    if (!shopData[shopName]) shopData[shopName] = {};
    if (!shopData[shopName][category]) shopData[shopName][category] = { text: '', photos: [] };

    if (shopData[shopName][category].photos.length >= 5) {
        ctx.reply('❌ Можно добавить максимум 5 фото.');
        return;
    }

    shopData[shopName][category].photos.push(fileID);
    saveToFile({ owner, helpers: [...helpers], shopData, stats });
    ctx.reply(`✅ Фото добавлено в "${shopName}", категория "${category}".`);
    logAction(ctx, '/addphoto', `${shopName}/${category}`);
});

bot.command('clearshop', (ctx) => {
    if (!isHelper(ctx)) {
        ctx.reply('❌ Только хелпер или владелец могут использовать эту команду.');
        return;
    }
    const shopName = ctx.message.text.split(' ')[1];
    if (!shopData[shopName]) {
        ctx.reply('❌ Такого магазина не существует.');
        return;
    }
    shopData[shopName] = {};
    saveToFile({ owner, helpers: [...helpers], shopData, stats });
    ctx.reply(`✅ Все данные магазина "${shopName}" очищены.`);
    logAction(ctx, '/clearshop', shopName);
});

bot.command('backupdata', (ctx) => {
    if (!isAdmin(ctx)) {
        ctx.reply('❌ Только владелец может использовать эту команду.');
        return;
    }
    const dataStr = JSON.stringify({ owner, helpers: [...helpers], shopData, stats }, null, 2);
    ctx.replyWithDocument({ source: Buffer.from(dataStr), filename: 'backup.json' });
    logAction(ctx, '/backupdata');});

bot.command('listshops', (ctx) => {
    if (!isHelper(ctx)) {
        ctx.reply('❌ Только хелпер или владелец могут использовать эту команду.');
        return;
    }
    const shops = Object.keys(shopData).join(', ');
    ctx.reply(`🛒 Список магазинов:\n${shops}`);
    logAction(ctx, '/listshops');
});

bot.on('text', (ctx) => {
    const state = userStates[ctx.from.id];
    if (state && state.mode === 'waiting_shop_category') {
        const category = ctx.message.text.trim();
        state.category = category;
        state.mode = 'waiting_item_text';
        ctx.reply('Теперь отправьте описание для этой категории:');
    } else if (state && state.mode === 'waiting_item_text') {
        const { shopName, category } = state;
        if (!shopData[shopName]) shopData[shopName] = {};
        if (!shopData[shopName][category]) shopData[shopName][category] = { text: '', photos: [] };
        shopData[shopName][category].text = ctx.message.text;
        saveToFile({ owner, helpers: [...helpers], shopData, stats });
        ctx.reply(`✅ Описание добавлено в "${shopName}", категория "${category}".`);
        logAction(ctx, 'manual_setitem', `${shopName}/${category}`);
        delete userStates[ctx.from.id];
    }
});

bot.on('photo', (ctx) => {
    const state = userStates[ctx.from.id];
    if (state && state.mode === 'waiting_photos') {
        const { shopName, category } = state;
        const fileID = ctx.message.photo.slice(-1)[0].file_id;
        if (shopData[shopName][category].photos.length < 5) {
            shopData[shopName][category].photos.push(fileID);
            saveToFile({ owner, helpers: [...helpers], shopData, stats });
            ctx.reply('✅ Фото добавлено.');
            logAction(ctx, 'manual_addphoto', `${shopName}/${category}`);
        } else {
            ctx.reply('❌ Можно добавить максимум 5 фото.');
        }
    }
});

bot.launch();
console.log('Бот запущен...');
