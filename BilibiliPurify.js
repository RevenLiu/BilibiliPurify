// ==UserScript==
// @name         Bilibili Purify
// @name:zh-CN   Bilibili纯粹化
// @namespace    https://github.com/RevenLiu
// @version      2.1.1
// @description  一个用于Bilibili平台的篡改猴脚本。以一种直接的方式抵抗商业化平台对人类大脑的利用。包含重定向首页、隐藏广告、隐藏推荐视频、隐藏评论区等功能，削弱平台/媒体对你心理的操控，恢复你对自己注意力和思考的主导权。
// @author       RevenLiu
// @license      MIT
// Copyright (c) 2025 Reven
// https://github.com/RevenLiu/BilibiliPurify
//
// 本项目采用 MIT 许可证发布。使用、修改和再分发请遵守
// LICENSE 文件中的许可条款。
// 为尊重原作者及方便用户追溯项目来源，衍生版本请保留
// 原始版权声明、作者信息及原项目链接；修改者可注明：
// RevenLiu (modified by 你的名字)
// @icon         https://raw.githubusercontent.com/RevenLiu/BilibiliPurify/main/Icon.png
// @homepage     https://github.com/RevenLiu/BilibiliPurify
// @supportURL   https://github.com/RevenLiu/BilibiliPurify/issues
// @match        https://www.bilibili.com/
// @match        https://www.bilibili.com/?*
// @match        https://www.bilibili.com/*
// @match        https://search.bilibili.com/*
// @match        https://space.bilibili.com/*
// @match        https://message.bilibili.com/*
// @match        https://t.bilibili.com/*
// @match        https://live.bilibili.com/*
// @match        https://link.bilibili.com/*
// @match        https://account.bilibili.com/*
// @match        https://passport.bilibili.com/*
// @match        https://pay.bilibili.com/*
// @match        https://music.bilibili.com/*
// @match        https://member.bilibili.com/*
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      www.bilibili.com
// @connect      live.bilibili.com
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';

    const __AUTHOR__   = 'RevenLiu';
    const __HOMEPAGE__ = 'https://github.com/RevenLiu/BilibiliPurify';
    const __LICENSE__  = 'MIT';
    const __VERSION__  = '2.1.1';

    
    try {
        console.info(
            `%c Bilibili 纯粹化 %c ${__VERSION__} · ${__AUTHOR__} `,
            'background:#00a1d6;color:#fff;border-radius:3px 0 0 3px;padding:2px 4px;font-weight:bold;',
            'background:#e7f5fb;color:#0a5b76;border-radius:0 3px 3px 0;padding:2px 4px;',
            `\n${__HOMEPAGE__} · ${__LICENSE__} License`
        );
    } catch (e) {
    }

    // 搜索页顶部栏初始化竞态修复：
    // B 站搜索页通过 <script async src="...bili-header.umd.js" onload="initializeHeader()">
    // 加载顶栏脚本，而 initializeHeader 定义在紧随其后的内联 <script> 中。
    // 若异步脚本先执行完，onload 会在 initializeHeader 定义前触发，导致
    // ReferenceError 且顶栏不再初始化。这里提前挂一个占位函数，待页面内联脚本
    // 定义真正的 initializeHeader 后再调用它。
    (function fixSearchHeaderInitRace() {
        if (window.location.hostname !== 'search.bilibili.com') return;

        const pageWindow = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ? unsafeWindow : window;
        if (typeof pageWindow.initializeHeader === 'function') return;

        let handled = false;
        const pendingInitializeHeader = function() {
            if (handled) return;
            handled = true;

            const callRealInitializeHeader = () => {
                const realInitializeHeader = pageWindow.initializeHeader;
                if (typeof realInitializeHeader === 'function' && realInitializeHeader !== pendingInitializeHeader) {
                    realInitializeHeader();
                    return true;
                }
                return false;
            };

            const retryUntilRealFunction = () => {
                if (callRealInitializeHeader()) return;
                let retries = 0;
                const timer = setInterval(() => {
                    if (callRealInitializeHeader() || ++retries > 50) {
                        clearInterval(timer);
                    }
                }, 20);
            };

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', retryUntilRealFunction, { once: true });
            } else {
                retryUntilRealFunction();
            }
        };

        pageWindow.initializeHeader = pendingInitializeHeader;
    })();

    // 首页重定向逻辑
    if (window.location.hostname === 'www.bilibili.com' && window.location.pathname === '/') {
        window.location.replace('https://search.bilibili.com/');
        return;
    }

    // 热度榜页重定向逻辑
    if (window.location.hostname === 'www.bilibili.com' && window.location.pathname.includes("/popular/")) {
        window.location.replace('https://search.bilibili.com/');
        return;
    }

    // 使用 CSS 隐藏元素
    const hideSelectors = [
        // ===== v2.0.0 =====

        //信封红点
        'div.red-num--message',
        //视频页评论区
        '#commentapp',
        //番剧页评论区
        '#comment-body',
        //番剧放映室评论区
        '#comment_module',
        //专栏评论区
        '#comment-wrapper',
        //音频页评论区
        '#song-comment',

        //小黑屋评论区
        'div.comment-wrap',
        //小黑屋列表评论条数文字
        'p.comment',

        //文章内部评论区
        'div.bili-tabs.opus-tabs',
        'div.bili-tabs__content',
        'div.bili-tabs.dyn-tabs',
        //文章内部评论按钮
        'div.side-toolbar__action.comment',
        //文章内部交互数值信息
        'div.side-toolbar__action__text',
        //文章内部作者编号装扮
        'div.opus-module-author__decorate',
        //文章内作者头像框
        'div[class="b-avatar__layer center"][data-layer-tag="PENDENT_LAYER"]',

        //顶部栏回复、点赞、@按钮
        'a[href$="reply"]',
        'a[href$="love"]',
        'a[href$="at"]',
        //顶部栏等级图标
        'div.vip-item',
        //顶部栏左上首页下拉菜单三角标
        'svg.trigger-arrow',
        //顶部栏大会员按钮
        'div.vip-entry.right-entry__item',
        'a[href*="account.bilibili.com/big"]',
        //顶部栏游戏中心
        'a[href*="game.bilibili.com/platform"]',
        //顶部栏下载客户端按钮
        'a[href*="app.bilibili.com/"]',
        //顶部栏广告入口
        'a.loc-entry',
        //老顶部栏个人头像对话框粉丝显示
        'a.count-item[href$="fans"]',
        //老顶部栏个人头像对话框等级
        'div.level-content',

        //各类视频条底部按钮
        'div.bili-dyn-item__action',
        //视频页交互数值信息
        'span.video-like-info.video-toolbar-item-text',
        'span.video-coin-info.video-toolbar-item-text',
        'span.video-fav-info.video-toolbar-item-text',
        'span.video-share-info.video-toolbar-item-text',
        'div.video-share-info.video-toolbar-item-text',
        //视频页正在观看人数文字
        //视频页已装填弹幕文字
        'div.bpx-player-video-info',
        //视频页up主社交数值显示
        'p.social',
        //视频页up主会员图标
        'span.user-label',
        //视频页up主认证图标
        'img.official-icon',
        //视频页up主贝壳会员图标
        'span.bili-avatar-nft-icon',
        //视频页up主头像框
        'div.bili-avatar-pendent-dom',
        //视频页up主头像直播显示
        'div.live-mask',
        'div.live-cycle',
        //视频页面笔记点赞量
        'div.note-like',
        //视频页面笔记用户等级图标
        'div.up-level-icon.svg-icon',
        'div.up-level.svg-icon',
        //视频页面笔记详情用户粉丝量
        'div.up-fans',
        //视频页面笔记详情交互数据显示
        'span.tab-num',
        //稍后再看播放页列表播放数
        'div.views',
        //视频页播放量显示
        'div.view.item',
        //视频页弹幕量显示
        'div.dm.item',
        //视频页充电popup人数显示
        'div.count-people',
        //视频页列表/合集总播放量
        'div.total-view',
        //视频页老粉图标
        'div.triple-oldfan-entry',
        //视频页平台认证文字
        'div.official-wrapper',
        //视频页播放器下方广告
        'div.video-resource-list',
        //播放器内弹幕点赞数量
        'div.bpx-player-dm-tip-like-num',
        //播放器内弹幕点赞图标
        'span.bili-danmaku-x-liked-icon',
        'span.bili-danmaku-x-high-icon',
        //播放器内弹窗
        'div.bpx-player-cmd-dm-wrap',

        //直播页看过和点赞数
        'div[class="icon-ctnr live-skin-normal-a-text"]',
        'div[class="icon-ctnr live-skin-normal-a-text not-hover"]',
        //直播页人数列表
        'div.rank-list-section',
        //直播页大航海popup人数显示
        'div[class="total flex"]',
        //直播页人员进入提示
        '#brush-prompt',
        //直播分区列表眼睛数值
        'div[class*="Item_watched_wrap"]',
        'div[class*="Item_onlineCount"]',
        //直播页chat房管图标
        'div.admin-icon.dp-i-block.p-relative.v-middle',
        //直播页抽奖popup
        'div.lottery-user-container',
        //直播页up主认证图标
        'div.blive-avatar-icons',
        'div.blive-avatar-icon',
        //直播页活动样式下方用户认证图标
        '.activity-follow-face::after',
        //直播页播放器上方栏活动入口按钮
        'div.activity-gather-entry',
        //直播页主播昵称下点赞数
        'div.heat-index-scroll-wrapper.heat-index-scroll',
        //直播页chat底部一起玩广告卡
        'div.play-card-box',
        //直播页播放效果评分弹窗
        'div.research-container',
        //直播页直播小队粉丝数
        'div.fans-count',
        //直播页chat位置卡片形提示框
        'div.all-guide-cards',
        'div.relocated-cards-area',

        //动态页视频播发量弹幕量显示
        'div.bili-dyn-card-video__stat__item',
        //动态页自身粉丝数量显示
        'a.bili-dyn-my-info__stat__item[href$="fans/fans"]',
        //动态页自身等级图标
        'div.info__icon',
        //动态页他人社交数据
        'div.bili-user-profile-view__info__stats',
        //动态页他人大会员图标
        'div.bili-user-profile-view__info__level',
        'div.bili-user-profile-view__info__viplabel',
        //动态页他人头像认证图标
        'span.bili-user-profile-view__avatar__icon',
        'i.officialverify--0',
        'i.officialverify--1',
        //动态页认证文字
        'div.bili-user-profile-view__info__officialverify',
        //动态页话题社交数据
        'div.bili-topic-item__cloud__desc',
        
        //搜索页视频播放量弹幕量显示
        'span.bili-video-card__stats--item',
        //搜索页番剧评分
        'div.score.media-card-content-footer-score',
        //搜索页直播眼睛数值
        'div.bili-live-card__stats--item',
        //搜索页等级图标
        'svg.level-icon',
        //搜索页账号验证图标
        'span.bili-avatar-icon.bili-avatar-right-icon',
        //搜索页游戏/课程/活动广告
        'div.activity-game-list.i_wrapper.search-all-list',
        //搜索页百大特殊遮罩
        'div.bili-100-bg',
        //搜索页百大特殊金人
        'img.bili-100-img',
        //搜索页大块品牌广告
        'div.brand-ad-pic-card',


        //番剧页评分及数值信息
        'div.media-info-datas',
        //番剧页承包榜
        'div.media-sponsor-wrapper.clearfix',
        //番剧页点评
        'div.bangumi-media',
        //番剧播放页评分
        'div.mediainfo_mediaRating__C5uvV',
        //番剧播放页数值信息
        'div.mediainfo_mediaDesc__jjRiB[style="margin-bottom:12px"]',
        //番剧放映厅数值显示
        'div.media-count',
        //番剧放映厅顶部栏广告
        'a[href$="/relation/fans"]',
        'div.loc-mc-box',

        //个人主页导航栏
        "a.active.router-link-exact-active.nav-statistics__item.jumpable",
        "div.nav-statistics__item",
        //个人主页 关注者社交数据
        "#follow",
        "#fans",
        //个人主页等级图标 (视频页up主等级图标)
        "a.level",
        //个人主页大会员图标
        "div.vip",
        //个人空间头像直播状态
        'a.live-ani',
        //个人主页粉丝勋章
        "div.fans-medal",
        //个人主页充电数
        "div.elec-status__count",
        //个人主页游戏
        'div.game-section',
        //个人主页动态编号装扮
        'div.bili-dyn-item__ornament',
        //个人主页头像大会员图标
        'div[class="b-avatar__layer"]',
        //个人空间右侧平台认证
        'div.auth-section',
        //个人主页最近点赞视频列表
        'div.like-section',
        //个人主页最近投币视频列表
        'div.coin-section',
        //个人空间右侧视频预约人数
        '#app > main > div.space-home > div.aside > div:nth-child(3) > div > div.aside-card__content > div > div.subscribe-section-warp > div > div.subscribe-item-subtitle > div',


        //私信页头像认证图标
        'div[class="bili-avatar__layer"]',

        //专栏内部悬浮工具栏数值显示
        "span.toolbar-item__num",
        //专栏内部粉丝数
        'span.fans',
        'span.fans-num',
        //专栏内部文章数
        'span.view',
        'span.view-num',
        //专栏页专栏数据显示
        'div.article-item__stats',
        //专栏内部作者等级
        'span.level',
        //专栏内部作者勋章
        'div.nameplate-holder',
        //专栏文集页面社交数据
        'div.view',
        'div[class="like"]',
        'div.reply',
        //专栏文集页面作者勋章图标
        'img.nameplate',

        //音频页播放量
        'div.song-play-num',
        //音频页收听/关注显示
        'div.follow-num.clearfix',
        //音频页按钮数据显示
        'span.song-share > div',

        //游戏赛事详情页评论区
        'div.match-comment-wrap',

        //话题页社交数据
        'div.action-module',
        'div.topic-title.title-gap > span',
        //话题页活动广告
        'div.active-card',

        //迷你评论区/点赞文字 (包括动态页，话题页等)
        'div.bili-dyn-item__interaction',
        
        // =====           =====

        //左上入口栏广告
        'li.v-popover-wrap.left-loc-entry',
        //视频页右侧小广告
        'div.video-card-ad-small',
        //视频页右侧广告
        'div.slide-ad-exp',
        //视频页视频推荐列表
        'div.recommend-list-v1',
        //列表视频页推荐列表
        'div.recommend-list-container',
        //视频页右侧底部广告
        'div.ad-report.ad-floor-exp.right-bottom-banner',
        //视频页荣誉标识
        'a.honor.item',
        //视频页活动
        'div.activity-m-v1.act-end',
        //视频页左侧条形广告
        'div.ad-report.strip-ad.left-banner',
        //视频页合集列表 (开启会同时导致分p消失)
        //'div.video-pod.video-pod',
        //视频页播放器下方条形广告
        'div.activity-m-v1.act-now',
        //视频页音乐标签点击后视频推荐列表
        'div._pcDetailCardList_0f3be_6',
        //热搜
        'div.trending',
        //搜索页封面播放器
        'div.v-inline-player',
        //右上入口栏大会员
        'a.right-entry__outside.right-entry--vip',
        //右上入口栏头像下拉菜单会员中心
        'div.vip-entry-containter',
        //左上入口栏杂项
        'a.default-entry',
        //左上入口栏下载客户端按钮
        'a.download-entry.download-client-trigger',
        //左上入口栏首页下拉菜单
        'div.v-popover.is-bottom-start',
        //左上入口栏首页箭头图标
        'svg.mini-header__arrow',
        //视频结束推荐
        'div.bpx-player-ending-related',
        //关注引导 (视频内)
        'div.bpx-player-top-left-follow',
        //三连引导 (视频内)
        'div.bili-danmaku-x-guide.bili-danmaku-x-show',
        //投票弹幕 (视频内)
        'div.bili-danmaku-x-vote.bili-danmaku-x-show',
        //互动引导 (视频内)
        'div.bili-danmaku-x-guide-all.bili-danmaku-x-guide.bili-danmaku-x-show',
        //关联视频 (视频内)
        'div.bili-danmaku-x-link.bili-danmaku-x-show',
        //评分弹幕及小图片 (视频内)
        'div.bili-danmaku-x-score.bili-danmaku-x-show',
        'div.bili-danmaku-x-cmd-shrink.bili-danmaku-x-show',
        //流畅度反馈弹窗 (视频内)
        'div.bpx-player-qoeFeedback.bpx-player-qoeFeedback-score',
        //动态页面热搜
        'div.bili-dyn-search-trendings',
        //剧播放页推荐列表
        'div.recommend_wrap__PccwM',
        //剧播放页大会员广告
        'div.paybar_container__WApBR',
        //剧播放页右侧大会员购买广告
        '#pc-cashier-wrapper-normal',
        '#pc-cashier-wrapper-wide',
        'div.paybar_container__WApBR',
        //剧播放页播放器大会员购买广告
        '#pc-cashier-wrapper-video',
        //剧播放页播放器大会员广告弹窗
        'div.bpx-player-toast-wrap',
        //剧播放页播放器试看结束购买引导
        'div.paywall_vipRightWrap__U6Tw3',
        'div.paywall_btnItemWrap__s351D.paywall_bigBtn__6S6pz',
        'div.paywall_rightBox__pFhO_',
        //直播首页顶部播放器
        'div.player-area-ctnr.border-box.p-relative.t-center',
        //直播首页广告/公告/推荐
        'div.grid-col-1.grid-col.v-top.dp-i-block',
        'div.grid-col-3,grid-col,v-top,dp-i-block',
        'div.flip-view p-relative.over-hidden.w-100',
        //直播首页推荐直播
        'div.recommend-area-ctnr',
        'div.area-detail-ctnr.m-auto',
        //直播页左上入口栏
        'div.nav-items-ctnr.dp-i-block.v-middle',
        //直播页左上入口栏更多按钮
        'div.showmore-link.p-relative.f-left',
        //直播页右上入口栏
        'div.shortcuts-ctnr.h-100.f-left',
        //直播页右上入口栏头像菜单
        'div.user-panel.p-relative.border-box.none-select.panel-shadow',
        //直播页横向礼物栏
        'div.gift-panel.base-panel.live-skin-coloration-area.gift-corner-mark-ui',
        //直播页电池立即充值文字
        'div.recharge-ent-info',
        //直播页大航海立即上船文字
        'div.guard-ent-info',
        //直播页超能理事会图标
        'div.left-part-ctnr.vertical-middle.dp-table.section.p-relative.adaptive',
        //直播页横向活动栏
        'div.activity-gather-entry.activity-entry.s-activity-entry',
        'div.rank-entry-play.rank-entries.hot-normal-area',
        'div.gift-planet-entry',
        //直播页观众列表排名图标
        'div.rank',
        //直播页观众列表贡献值
        'div.score.live-skin-normal-text',
        //直播页观众列表送礼引导文字'
        'div.need.live-skin-normal-text.opacity6',
        'div.switch-box',
        //直播页观众列表排行榜按钮
        'div.tab-box',
        //直播页观众列表粉丝勋章
        'div.fans-medal.fans-medal-item',
        //直播页观众列表等级勋章
        'div.wealth-medal.wealth',
        //直播页观众列表大航海头像框
        'div.guard-frame',
        //直播页观众列表榜前三显示
        'div.top3.top3-3',
        'i.rank-icon.rank-icon-1.v-middle',
        'i.rank-icon.rank-icon-2.v-middle',
        'i.rank-icon.rank-icon-3.v-middle',
        'i.top1-rank-icon',
        'i.top2-rank-icon',
        'i.top3-rank-icon',
        //直播页大航海
        'div.item.live-skin-normal-text.dp-i-block.live-skin-separate-border.border-box.t-center.pointer.tab-item.opacity6',
        //直播页粉丝团\大航海购买页购买引导
        'div.right-list.flex.small-right',
        'div.subtitle.m-b-30.text-12.font-bold.lh-14',
        'div.h-54.w-full.flex.items-center',
        'div.right-list.flex',
        'div.medal',
        'div.fans-equity',
        'div.m-b-50.m-t-30.h-22.flex.flex-row.items-center.border-rd-11.p-l-4.p-r-6',
        'div.relation-rights-wrapper.relative.m-auto.box-border.max-w-423.border-rd-12.bg-white.p-12.p-t-20.relative.z-2.m-b-10',
        'div.guard-bonus-wrapper.m-auto.m-b-12.box-border.max-w-423.border-rd-12.bg-white.p-12.p-t-20',
        'div.platform-rights-wrapper.m-auto.box-border.max-w-423.border-rd-12.bg-white.p-12.p-b-0.p-t-20',
        //直播页粉丝团\大航海购买页粉丝团成员榜大航海勋章
        'div.rights',
        //直播页粉丝团\大航海购买页粉丝团成员榜排名名次
        'div.rank-icon',
        //直播页粉丝团\大航海购买页舰队权益购买引导
        'div.m-t-16.flex.items-center.justify-center.text-14',
        //直播页粉丝团\大航海购买页舰队权益大航海图标
        'div.m-r-5.h-26.w-26.bg-cover',
        //直播页等级勋章
        'div.wealth-medal-ctnr.fans-medal-item-target.dp-i-block.p-relative.v-middle',
        //直播页粉丝勋章
        'div.fans-medal-item-ctnr.fans-medal-item-target.dp-i-block.p-relative.v-middle',
        //直播页聊天框装扮
        'div.title-label.dp-i-block.p-relative.v-middle',
        //直播页聊天框信息提示/互动引导
        'div.chat-item.common-danmuku-msg.border-box',
        'div.chat-item.convention-msg.border-box',
        'div.chat-item.misc-msg.guard-buy',
        '#combo-card',
        'div.super-gift-item animation',
        'div.welcome-section-bottom',
        //直播页聊天框礼物提示
        'div.content-ctnr.border-box.p-relative',
        'div.base-bubble-wrapper.super-gift-bubbles',
        'div.gift-anim-setting',
        'div.gift-bubble-setting',
        'div.chat-item.gift-item',
        //直播页聊天框SC
        'div.pay-note-setting',
        'div.msg-bubble-setting',
        'div.chat-item.danmaku-item.superChat-card-detail',
        'div.pay-note-panel',
        //直播页主播头像框
        'div.blive-avatar-pendant',
        //直播页播放器顶部移动式横幅广告
        'div.announcement-wrapper.clearfix.no-select',
        //直播页播放器左上小橙车提示
        'div.shop-popover',
        //直播页抽奖提示
        'div.participation-box.bg-100.lottery-start',
        'div.participation-box.bg-100.lottery-end',
        //直播页播放器结束推荐
        'div.web-player-ending-panel-recommendList',
        //直播页播放器上贴纸
        'div.sticker-item',
        //直播页弹幕图标
        'img.bili-danmaku-x-icon',
        //直播页弹幕连击
        'div.combo-danmaku',
        //直播页中心横向广告
        'div.flip-view.p-relative.over-hidden.w-100',
        //直播页主播心愿提示
        'div.gift-wish-card-root',
        //直播页互动指令窗口
        '#game-id',
        //观赛直播页轮播广告
        'div._root_bhaoj_2',
        //直播分区页大型横向广告
        'div.banner-ctn',
        //直播分区页横幅广告
        'div.index_flip-view-image-ctnr_ueRWr.index_ts-dot-4_afXVm',
        'div.index_flip-view-titles_ILDY7',
        //直播站点粉丝勋章页面顶部导航栏
        'div.mini-vip.van-popover__reference',
        'a.link.download-client-trigger.van-popover__reference',
        '[href="//manga.bilibili.com?from=bill_top_mnav"]',
        '[href="//www.bilibili.com/match/home/"]',
        '[href="//show.bilibili.com/platform/home.html?msource=pc_web"]',
        '[href="//live.bilibili.com"]',
        '[href="https://game.bilibili.com/platform/"]',
        '[href="//www.bilibili.com/anime/"]',
        'div.channel-menu-mini',
        'svg.navbar_pullup',
        //直播页PK
        'div.universal-pk-box'
    ];

    const cssRules = hideSelectors.map(selector =>
        `${selector} {
         display: none !important; 
         }`
    ).join('\n');

    // 相关样式
    const Styles = `
        :root {
            --bili-purify-bg: #ffffff;
            --bili-purify-bg-gradient: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
            --bili-purify-text-main: #1a1a1a;
            --bili-purify-text-sub: #666666;
            --bili-purify-text-hint: #999999;
            --bili-purify-input-bg: #fafafa;
            --bili-purify-input-border: #e8e8e8;
            --bili-purify-overlay: rgba(255, 255, 255, 0.95);
            --bili-purify-dialog-shadow: rgba(0, 0, 0, 0.15);
            --bili-purify-toggle-label: #61666d;
            --bp-menu-bg: #ffffff;
            --bp-menu-border: #e3e5e7;
            --bp-menu-shadow: 0 12px 32px rgba(0, 0, 0, 0.14), 0 2px 8px rgba(0, 0, 0, 0.06);
            --bp-menu-item-hover: #f4f6f8;
            --bp-menu-desc: #8a9099;
            --bp-switch-off: #c9ccd0;
            --bp-switch-on: #00aeec;
            --bp-trigger-hover: rgba(0, 0, 0, 0.05);
            --bp-trigger-active-bg: rgba(0, 174, 236, 0.1);
            --bp-dialog-overlay: rgba(0, 0, 0, 0.45);
        }

        [data-theme='dark'] {
            --bili-purify-bg: #18191c;
            --bili-purify-bg-gradient: linear-gradient(135deg, #2d2e32 0%, #18191c 100%);
            --bili-purify-text-main: #e7e9ed;
            --bili-purify-text-sub: #9499a0;
            --bili-purify-text-hint: #757a81;
            --bili-purify-input-bg: #2d2e32; /* 确保深色模式下输入框也是深色 */
            --bili-purify-input-border: #3d3e42;
            --bili-purify-overlay: rgba(24, 25, 28, 0.95);
            --bili-purify-dialog-shadow: rgba(0, 0, 0, 0.5);
            --bili-purify-toggle-label: #9499a0;
            --bp-menu-bg: #232529;
            --bp-menu-border: #35373c;
            --bp-menu-shadow: 0 16px 40px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.35);
            --bp-menu-item-hover: #2c2f34;
            --bp-menu-desc: #858b94;
            --bp-switch-off: #4a4d53;
            --bp-switch-on: #00aeec;
            --bp-trigger-hover: rgba(255, 255, 255, 0.08);
            --bp-trigger-active-bg: rgba(0, 174, 236, 0.16);
            --bp-dialog-overlay: rgba(0, 0, 0, 0.6);
        }

        /* 搜索页视频封面遮罩层 */
        .search-cover__mask {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.01);
            /* ↓修改这个来调节模糊度↓ */
            backdrop-filter: blur(10px);
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 2;
            transition: opacity 0.2s;
            will-change: transform;
        }

        /* 搜索页视频封面显示按钮 */
        .search-cover__button {
            padding: 8px 16px;
            background: #00aeec;
            color: white;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 14px;
            opacity: 0;
            transition: opacity 0.2s, background 0.2s;
            pointer-events: auto;
        }

        .search-cover__button.visible {
            opacity: 1;
        }

        .search-cover__button.mouse-in {
            background: #40c5f1;
        }
        
        /* 搜索页防护配置菜单 */
        .bp-config-container {
            display: flex;
            align-items: center;
            margin-left: auto;
            padding: 0 16px;
            list-style: none;
        }

        .bp-config-trigger {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            height: 32px;
            padding: 0 12px;
            background: transparent;
            border: 1px solid transparent;
            border-radius: 16px;
            color: var(--bili-purify-toggle-label);
            font-size: 14px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
            cursor: pointer;
            transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
        }

        .bp-config-trigger:hover {
            background-color: var(--bp-trigger-hover);
        }

        .bp-config-trigger.open {
            background-color: var(--bp-trigger-active-bg);
            color: #00aeec;
            border-color: rgba(0, 174, 236, 0.25);
        }

        .bp-config-trigger:focus-visible {
            outline: 2px solid #00aeec;
            outline-offset: 2px;
        }

        .bp-config-trigger-icon {
            width: 16px;
            height: 16px;
            flex: none;
        }

        .bp-config-trigger-label {
            user-select: none;
            white-space: nowrap;
        }

        .bp-config-chevron {
            width: 14px;
            height: 14px;
            flex: none;
            transition: transform 0.2s ease;
            opacity: 0.75;
        }

        .bp-config-trigger.open .bp-config-chevron {
            transform: rotate(180deg);
            opacity: 1;
        }

        .bp-config-menu {
            position: fixed;
            top: 0;
            left: 0;
            z-index: 1000;
            width: 304px;
            max-width: calc(100vw - 16px);
            box-sizing: border-box;
            background: var(--bp-menu-bg);
            border: 1px solid var(--bp-menu-border);
            border-radius: 12px;
            box-shadow: var(--bp-menu-shadow);
            color: var(--bili-purify-text-main);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
            overflow: hidden;
            opacity: 0;
            visibility: hidden;
            transform: translateY(-6px) scale(0.98);
            transform-origin: top right;
            transition: opacity 0.18s ease, transform 0.18s ease, visibility 0.18s ease;
        }

        .bp-config-menu.open {
            opacity: 1;
            visibility: visible;
            transform: translateY(0) scale(1);
        }

        .bp-config-menu-header {
            padding: 14px 16px 11px;
            border-bottom: 1px solid var(--bp-menu-border);
        }

        .bp-config-menu-title {
            display: flex;
            align-items: center;
            gap: 8px;
            margin: 0;
            font-size: 14px;
            font-weight: 600;
            line-height: 1.4;
            color: var(--bili-purify-text-main);
        }

        .bp-config-menu-title-dot {
            width: 4px;
            height: 14px;
            border-radius: 2px;
            background: #00aeec;
            flex: none;
        }

        .bp-config-menu-subtitle {
            margin: 4px 0 0 12px;
            font-size: 12px;
            line-height: 1.5;
            color: var(--bp-menu-desc);
        }

        .bp-config-menu-body {
            padding: 8px;
        }

        .bp-config-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            padding: 10px 10px;
            border-radius: 8px;
            transition: background-color 0.16s ease;
        }

        .bp-config-item:hover {
            background: var(--bp-menu-item-hover);
        }

        .bp-config-item-info {
            display: flex;
            flex-direction: column;
            gap: 3px;
            min-width: 0;
        }

        .bp-config-item-label {
            font-size: 13px;
            font-weight: 500;
            line-height: 1.4;
            color: var(--bili-purify-text-main);
        }

        .bp-config-item-desc {
            font-size: 11.5px;
            line-height: 1.45;
            color: var(--bp-menu-desc);
        }

        .bp-config-switch {
            position: relative;
            flex: none;
            width: 38px;
            height: 22px;
            padding: 0;
            border: none;
            border-radius: 11px;
            background-color: var(--bp-switch-off);
            cursor: pointer;
            transition: background-color 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .bp-config-switch::after {
            content: '';
            position: absolute;
            top: 2px;
            left: 2px;
            width: 18px;
            height: 18px;
            background-color: #ffffff;
            border-radius: 50%;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.28);
            transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .bp-config-switch.active {
            background-color: var(--bp-switch-on);
        }

        .bp-config-switch.active::after {
            transform: translateX(16px);
        }

        .bp-config-switch:focus-visible {
            outline: 2px solid #00aeec;
            outline-offset: 2px;
        }

        .bp-config-menu-footer {
            padding: 9px 16px 11px;
            border-top: 1px solid var(--bp-menu-border);
            font-size: 11.5px;
            line-height: 1.5;
            color: var(--bp-menu-desc);
            background: var(--bp-menu-item-hover);
        }

        /* 确认对话框样式 */
        .bp-confirm-overlay {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            box-sizing: border-box;
            padding: 16px;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            z-index: 10080 !important;
            margin: 0 !important;
            background-color: rgba(0, 0, 0, 0);
            transition: background-color 0.22s ease;
        }

        .bp-confirm-overlay.show {
            background-color: var(--bp-dialog-overlay);
        }

        .bp-confirm-overlay.closing {
            background-color: rgba(0, 0, 0, 0);
        }

        .bp-confirm-dialog {
            width: min(380px, calc(100vw - 32px));
            box-sizing: border-box;
            background: var(--bp-menu-bg);
            border: 1px solid var(--bp-menu-border);
            border-radius: 14px;
            box-shadow: var(--bp-menu-shadow);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
            overflow: hidden;
            opacity: 0;
            transition: opacity 0.2s ease;
        }

        .bp-confirm-overlay.show .bp-confirm-dialog {
            opacity: 1;
        }

        .bp-confirm-overlay.closing .bp-confirm-dialog {
            opacity: 0;
        }

        .bp-confirm-body {
            padding: 22px 22px 16px;
        }

        .bp-confirm-title {
            margin: 0 0 8px;
            font-size: 16px;
            font-weight: 600;
            line-height: 1.45;
            color: var(--bili-purify-text-main);
        }

        .bp-confirm-message {
            margin: 0;
            font-size: 13px;
            line-height: 1.65;
            color: var(--bili-purify-text-sub);
        }

        .bp-confirm-actions {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            padding: 0 22px 20px;
        }

        .bp-confirm-btn {
            height: 34px;
            padding: 0 16px;
            border: 1px solid transparent;
            border-radius: 8px;
            font-size: 13px;
            font-weight: 500;
            font-family: inherit;
            cursor: pointer;
            transition: background-color 0.18s ease, color 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
        }

        .bp-confirm-btn:active {
            transform: scale(0.97);
        }

        .bp-confirm-btn:focus-visible {
            outline: 2px solid #00aeec;
            outline-offset: 2px;
        }

        .bp-confirm-btn-cancel {
            background-color: transparent;
            border-color: var(--bp-menu-border);
            color: var(--bili-purify-text-sub);
        }

        .bp-confirm-btn-cancel:hover {
            background-color: var(--bp-menu-item-hover);
            color: var(--bili-purify-text-main);
        }

        .bp-confirm-btn-confirm {
            background-color: #00aeec;
            color: #ffffff;
        }

        .bp-confirm-btn-confirm:hover {
            background-color: #33bff0;
        }

        @keyframes fadeInText {
            from {
                opacity: 0;
                transform: translateY(-8px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
    `;

    
    // 注入所有 CSS
    GM_addStyle(cssRules + Styles);

    console.log('[Bilibili纯粹化] 样式已注入');

    // 监听 B 站原生主题切换
    function watchTheme() {
        const themeLink = document.getElementById('__css-map__');
        const updateTheme = () => {
            if (!themeLink) return;
            const isDark = themeLink.href.includes('dark.css');
            document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        };

        if (themeLink) {
            updateTheme();
            // 监听 href 属性变化
            const observer = new MutationObserver(updateTheme);
            observer.observe(themeLink, { attributes: true, attributeFilter: ['href'] });
        } else {
            setTimeout(watchTheme, 500);
        }
    }
    watchTheme();

    // 辅助函数 - 获取范围内随机整数
    function getRandomInt(min, max) {
        min = Math.ceil(min);
        max = Math.floor(max);
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * 自动检测并删除指定元素的特定 Class
     * @param {string} selector - CSS 选择器
     * @param {string} classToRemove - 需要移除的类名
     */
    function observeAndRemoveClass(selector, classToRemove) {
        const processElements = () => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                if (el.classList.contains(classToRemove)) {
                    el.classList.remove(classToRemove);
                }
            });
        };

        processElements();

        const observer = new MutationObserver((mutations) => {
            mutations.forEach(() => {
                processElements();
            });
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    /**
     * 自动检测并给指定元素的添加特定 Class
     * @param {string} selector - CSS 选择器
     * @param {string} classToAdd - 需要添加的类名
     */
    function observeAndAddClass(selector, classToAdd) {
        const processElements = () => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                if (!el.classList.contains(classToAdd)) {
                    el.classList.add(classToAdd);
                }
            });
        };

        processElements();

        const observer = new MutationObserver((mutations) => {
            mutations.forEach(() => {
                processElements();
            });
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    /**
     * 自动检测并修改指定元素的 Style
     * @param {string} selector - CSS 选择器
     * @param {Object} stylesToApply - 样式对象
     */
    function observeAndApplyStyle(selector, stylesToApply) {
        const processElements = () => {
            const elements = document.querySelectorAll(selector);
            const styleKeys = Object.keys(stylesToApply);

            elements.forEach(el => {
                if (styleKeys.length === 0) {
                    if (el.getAttribute('style') !== null && el.getAttribute('style') !== "") {
                        el.style.cssText = "";
                    }
                } else {
                    styleKeys.forEach(key => {
                        if (el.style[key] !== stylesToApply[key]) {
                            el.style[key] = stylesToApply[key];
                        }
                    });
                }
            });
        };

        processElements();

        const observer = new MutationObserver((mutations) => {
            processElements();
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style']
        });
    }

    /**
     * 监听并执行自定义逻辑
     * @param {string} selector - CSS 选择器
     * @param {function} callback - 找到元素后执行的回调函数
     */
    function observeAndExecute(selector, callback) {
        const processElement = (el) => {
            callback(el);

            const textObserver = new MutationObserver(() => {
                textObserver.disconnect();
                callback(el);
                textObserver.observe(el, { childList: true, characterData: true, subtree: true });
            });

            textObserver.observe(el, { childList: true, characterData: true, subtree: true });
        };

        const mainObserver = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1) {
                        if (node.matches(selector)) processElement(node);
                        node.querySelectorAll(selector).forEach(el => processElement(el));
                    }
                });
            }
        });

        document.querySelectorAll(selector).forEach(el => processElement(el));
        mainObserver.observe(document.documentElement, { childList: true, subtree: true });
    }

    //取消自动连播
    function autoContinuousOff(){
        let hasClicked = false; // 防止重复点击

        const observer = new MutationObserver(() => {
            // 查找自动连播容器
            const continuousBtn = document.querySelector('.continuous-btn');

            if (continuousBtn) {
                // 查找开启状态的按钮
                const switchBtnOn = continuousBtn.querySelector('.switch-btn.on');

                if (switchBtnOn && !hasClicked) {
                    hasClicked = true;
                    switchBtnOn.click();
                    console.log('[Bilibili纯粹化] 尝试关闭自动连播');

                    // 等待 500ms 后检查是否真的关闭了
                    setTimeout(() => {
                        const checkBtn = document.querySelector('.continuous-btn .switch-btn');
                        if (checkBtn && !checkBtn.classList.contains('on')) {
                            console.log('[Bilibili纯粹化] 自动连播已关闭');
                            observer.disconnect();
                        } else {
                            console.log('[Bilibili纯粹化] 自动连播关闭失败，继续尝试');
                            hasClicked = false; // 允许再次点击
                        }
                    }, 500);
                } else {
                    // 检查是否已经是关闭状态
                    const switchBtn = continuousBtn.querySelector('.switch-btn');
                    if (switchBtn && !switchBtn.classList.contains('on')) {
                        console.log('[Bilibili纯粹化] 已经是关闭状态');
                        observer.disconnect();
                    }
                }
            }
        });

        // 开始监听 DOM 变化
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });

        // 10秒后停止检查
        setTimeout(() => observer.disconnect(), 10000);
    }

    // 修复播放页滚动
    function fixScroll() {
        const style = document.createElement('style');
        style.textContent = `
            .left-container.scroll-sticky, 
            .right-container-inner.scroll-sticky {
                position: static !important;
            }
        `;
        document.head.appendChild(style);

        const targets = ['div.left-container', 'div.right-container-inner'];

        const lockElement = (el) => {
            el.classList.remove('scroll-sticky');
            el.style.setProperty('position', 'static', 'important');

            // 冻结 style 属性
            const originalStyle = el.style;
            Object.defineProperty(el, 'style', {
                get: () => originalStyle,
                set: () => {}, // 拦截赋值
                configurable: false
            });

            // 拦截 setAttribute
            const rawSetAttribute = el.setAttribute;
            el.setAttribute = function(name) {
                if (name.toLowerCase() === 'style') return;
                rawSetAttribute.apply(this, arguments);
            };
        };

        const observer = new MutationObserver(() => {
            targets.forEach(selector => {
                const el = document.querySelector(selector);
                if (el && !el.dataset.locked) {
                    el.dataset.locked = "true";
                    lockElement(el);
                }
            });
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    // 自动关闭弹幕
    const autoCloseDanmaku = () => {
        let executed = false;

        const tryClose = () => {
            if (executed) return;

            const container = document.querySelector('.bpx-player-dm-setting');
            const switchInput = document.querySelector('input.bui-danmaku-switch-input');

            if (container && switchInput && !container.classList.contains('disabled')) {
                switchInput.click();
                executed = true;
                console.log('[Bilibili纯粹化] 弹幕已关闭');
                observer.disconnect();
            } else if (container && container.classList.contains('disabled')) {
                executed = true;
                console.log('[Bilibili纯粹化] 弹幕已关闭');
                observer.disconnect();
            }
        };

        const observer = new MutationObserver(() => {
            tryClose();
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });

        tryClose();
    };


    // 视频页/列表播放页相关功能
    if (window.location.pathname.includes('/video/') || window.location.pathname.includes('/list/')) {
        autoContinuousOff();
        fixScroll();
        autoCloseDanmaku();

        //关注按钮 关注数隐藏
        const hideSubAmount = () => {
            const targets = document.querySelectorAll(`
                .follow-btn.not-follow, 
                .follow-btn.following,
                .bpx-player-ending-functions-follow
            `);

            targets.forEach(container => {
                if (container.style.display === 'none') return;

                const isFollowing = container.classList.contains('following') || 
                                    container.classList.contains('bpx-state-disabled') ||
                                    container.innerText.includes('已关注');
                
                const targetText = isFollowing ? '已关注' : '关注';

                const walk = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
                let node;
                
                while (node = walk.nextNode()) {
                    const trimmed = node.textContent.trim();
                    if (trimmed && trimmed !== targetText) {
                        // 只要包含“关注”字样或数字，就统一重写
                        if (trimmed.includes('关注') || /[\d.]+[万]?/.test(trimmed)) {
                            node.textContent = targetText;
                        }
                    }
                }
            });
        };

        const startObserver = () => {
            if (!document.body) {
                requestAnimationFrame(startObserver);
                return;
            }

            hideSubAmount();

            const observer = new MutationObserver((mutations) => {
                const shouldUpdate = mutations.some(m => 
                    m.type === 'childList' || m.type === 'characterData'
                );
                if (shouldUpdate) hideSubAmount();
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: true
            });
        };

        startObserver();


        // 隐藏特殊标签
        const hideSPTags = () => {
            const selectors = ['div.topic-tag', 'div.bgm-tag'];

            selectors.forEach(selector => {
                const elements = document.querySelectorAll(selector);
                elements.forEach(el => {
                    if (el && el.parentElement) {
                        if(el.parentElement.style.display != 'none') el.parentElement.style.setProperty('display', 'none', 'important');
                    }
                });
            });
        };
        hideSPTags();

        const tagObserver = new MutationObserver((mutations) => {
            hideSPTags();
        });

        tagObserver.observe(document.documentElement, {
            childList: true,
            subtree: true
        });

        observeAndApplyStyle('a.up-name.vip',{});
        observeAndRemoveClass('a.up-name.vip','vip');
        observeAndApplyStyle('a.name',{});
        observeAndApplyStyle('a.staff-name',{});
        observeAndApplyStyle('a.up-name',{color:'var(--text1)'});

        //将头像的直播间链接换为空间
        observeAndExecute('a.up-avatar', (el) => {
            if(el.getAttribute("href").includes("live")){
                el.setAttribute("href",document.querySelector('a.up-name').getAttribute("href"));
            }
        })

        //修复有头像框的头像大小
        observeAndExecute('.bili-avatar', (el) => {
            if(el.style.width == '40.8px'){
                el.style.width = '48px';
                el.style.height = '48px';
                el.style.transform = 'translate(0px, 0px)';
            }
        })

    }

    //剧播放页相关功能
    if (window.location.pathname.includes('/bangumi/play') || window.location.pathname.includes('/watchroom/')) {
        fixScroll();
        autoCloseDanmaku();

        const hideDataText = () => {
            const texts = document.querySelectorAll('span.info-text');
            if(!texts) return;
            texts.forEach(text => {
                if(text.textContent.trim() != "一起看"){
                    text.style.setProperty('display', 'none', 'important');
                }
            })
        };
        hideDataText();

        const startObserver = () => {
            if (!document.body) {
                setTimeout(startObserver, 10);
                return;
            }

            hideDataText();

            const observer = new MutationObserver(hideDataText);
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        };

        startObserver()
    }

    //信息页
    if (window.location.hostname == ("message.bilibili.com")){
        const hideMessages = () => {
            const items = document.querySelectorAll('div.message-sidebar__item-name');
            items.forEach(item => {
                const text = item.textContent.trim();
                if (text === "回复我的" || text === "收到的赞" || text === "@ 我的") {
                    item.parentElement?.style.setProperty('display', 'none', 'important');
                }
            });
        };

        hideMessages();

        const startObserver = () => {
            if (!document.body) {
                setTimeout(startObserver, 10);
                return;
            }

            hideMessages();

            // 启动观察者
            const observer = new MutationObserver(hideMessages);
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        };

        startObserver()
    }

    // 空间页 / 稍后再看
    if (window.location.hostname == ("space.bilibili.com") || window.location.pathname.includes("/watchlater/list")){
        const hideViews = () => {
            const danmakus = document.querySelectorAll('i.sic-BDC-danmu_square_line');
            danmakus.forEach(danmaku => {
                danmaku.parentElement?.style.setProperty('display', 'none', 'important');
            });
            const views = document.querySelectorAll('i.sic-BDC-playdata_square_line');
            views.forEach(view => {
                view.parentElement?.style.setProperty('display', 'none', 'important');
            });
            const thumbsups = document.querySelectorAll('i.sic-BDC-hand_thumbsup_line');
            thumbsups.forEach(thumbup => {
                thumbup.parentElement?.style.setProperty('display', 'none', 'important');
            })
            const headsetAudios = document.querySelectorAll('i.sic-BDC-headset_audio_line');
            headsetAudios.forEach(headsetAudio => {
                headsetAudio.parentElement?.style.setProperty('display', 'none', 'important');
            })
            const eyeIcons = document.querySelectorAll('i.sic-BDC-eye_browse_line')
            eyeIcons.forEach(eyeIcon => {
                eyeIcon.parentElement?.style.setProperty('display', 'none', 'important');
            })
        };

        const hideSocialDataForSubList = () => {
            const hideStyle = `
                #follow, #fans, #like, #ov-icon, #ov, #level, #vip {
                    display: none !important;
                }
                #name {
                    color: var(--text1) !important;
                }
                `;

            const profile = document.querySelector('bili-user-profile');
            if(!profile) return;
            const shadow = profile.shadowRoot;
            if (shadow) {
                const sheet = new CSSStyleSheet();
                sheet.replaceSync(hideStyle);
                shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
            }
        }

        const hideFansCollapseList = () => {
            const headers = document.querySelectorAll('div.vui_collapse_item_header');
            if(!headers) return;
            headers.forEach(header => {
                if(header.textContent.trim().includes("粉丝")) {
                    header.parentElement?.style.setProperty('display', 'none', 'important');
                }
            })
        }

        hideViews();
        hideSocialDataForSubList();
        hideFansCollapseList();

        const startObserver = () => {
            if (!document.body) {
                setTimeout(startObserver, 10);
                return;
            }

            hideViews();
            hideSocialDataForSubList();
            hideFansCollapseList();

            const hvObserver = new MutationObserver(hideViews);
            hvObserver.observe(document.body, {
                childList: true,
                subtree: true
            });

            const hsObserver = new MutationObserver(hideSocialDataForSubList);
            hsObserver.observe(document.body, {
                childList: true,
                subtree: true
            });

            const hfObserver = new MutationObserver(hideFansCollapseList);
            hfObserver.observe(document.body, {
                childList: true,
                subtree: true
            });
        };

        startObserver();

        observeAndRemoveClass('span.bili-dyn-title__text','normal-vip-color');
        observeAndAddClass('span.bili-dyn-title__text','default');
        observeAndApplyStyle('a.bili-user-profile-view__info__uname',{});
        observeAndApplyStyle('a.relation-card-info__uname.vip',{});
        observeAndRemoveClass('a.relation-card-info__uname','vip');
        observeAndApplyStyle('a.relation-card-info__uname',{color:'var(--text1)'});

        //关注按钮老粉样式
        observeAndRemoveClass('.space-follow-btn.oldfan','oldfan')

    }

    // 番剧信息页
    if (window.location.pathname.includes('/bangumi/media/')){
        const hideCommentBtn = () => {
            const container = document.querySelector('ul[class="clearfix"]');
            if(!container) return;
            if(!container.childNodes) return;
            container.childNodes.forEach(li => {
                if(li.textContent.trim() != "作品详情") {
                    li.style.setProperty('display', 'none', 'important');
                }
            });
        };

        const hideRelatedVideos = () => {
            const titles = document.querySelectorAll('div.media-tab-module-title');
            if(!titles) return;
            titles.forEach(title => {
                if(title.textContent.trim() == "相关视频"){
                    title.parentElement?.style.setProperty('display', 'none', 'important');
                }
            })
        }

        hideRelatedVideos();
        hideCommentBtn();

        const startObserver = () => {
            if (!document.body) {
                setTimeout(startObserver, 10);
                return;
            }

            hideCommentBtn();
            hideRelatedVideos();

            // 启动观察者
            const cmtObserver = new MutationObserver(hideCommentBtn);
            cmtObserver.observe(document.body, {
                childList: true,
                subtree: true
            });

            const rvdObserver = new MutationObserver(hideRelatedVideos);
            rvdObserver.observe(document.body, {
                childList: true,
                subtree: true
            });
        };

        startObserver()
    }

    // 搜索页功能
    if (window.location.hostname == "search.bilibili.com") {

        const blockedKeywordsForBtn = ['粉丝数', '等级', '点赞', '评论', '最多播放', '最多收藏', '最多喜欢', '最多点击'];

        const style = document.createElement('style');
        style.innerHTML = `
            .hide-social-btn { 
                display: none !important; 
            }
        `;
        (document.head || document.documentElement).appendChild(style);

        // 核心清理函数
        const cleanBilibiliSearch = () => {
            // --- 隐藏按钮 ---
            const buttons = document.querySelectorAll('button.vui_button--tab');
            buttons.forEach(btn => {
                const shouldHide = blockedKeywordsForBtn.some(keyword => btn.textContent.includes(keyword));
                if (shouldHide) {
                    btn.classList.add('hide-social-btn');
                }
            });

            // --- 删除文字内容 ---
            const regex = /\d+(\.\d+)?[万亿]?\s*(人关注直播间|粉丝|点赞|条评论|个视频)/g;
            const residueRegex = /^[·\s\u00A0]+|[·\s\u00A0]+$/g;

            const selectors = '.text_ellipsis, .atc-info, .text2, [data-v-2532694c], [data-v-1d775126], [data-v-313a3d44]';
            document.querySelectorAll(selectors).forEach(el => {
                if (!el) return;

                // 清理 title 
                const oldTitle = el.getAttribute('title');
                if (oldTitle && regex.test(oldTitle)) {
                    el.setAttribute('title', oldTitle.replace(regex, '').replace(residueRegex, '').trim());
                }

                // 清理文本
                const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
                let node;
                while (node = walk.nextNode()) {
                    if (regex.test(node.nodeValue)) {
                        node.nodeValue = node.nodeValue.replace(regex, '').replace(residueRegex, '').trim();
                    }
                }

                if (el.children.length === 0 && (el.textContent.trim() === '·' || el.textContent.trim() === '')) {
                    el.textContent = '';
                }
            });

            // 综合栏用户粉丝数
            const userDescElements = document.querySelectorAll('p.user-video-desc');
            if (userDescElements.length > 0) {
                userDescElements.forEach(el => {
                    let htmlContent = el.innerHTML;

                    const fanCountRegex = /(粉丝|视频)：[\d\.万]+(\s·\s)?/;

                    if (fanCountRegex.test(htmlContent)) {
                        el.innerHTML = htmlContent.replace(fanCountRegex, '');
                    }
                });
            }
        };


        const startObserver = () => {
            const targetNode = document.body || document.documentElement;
            if (!targetNode) {
                setTimeout(startObserver, 50);
                return;
            }

            const observer = new MutationObserver(() => {
                window.requestAnimationFrame(cleanBilibiliSearch);
            });

            observer.observe(targetNode, {
                childList: true,
                subtree: true
            });

            cleanBilibiliSearch();
        };

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', startObserver);
        } else {
            startObserver();
        }
    }

    // 专栏页
    if (window.location.pathname.includes('/read/')) {
        const style = document.createElement('style');
        style.textContent = `
            /* 隐藏文章信息栏中除发布时间外的所有 span (浏览、点赞、评论) */
            .article-read-info span:not(.publish-text) {
                display: none !important;
            }

            /* 移除信息栏中多余的点号分隔符*/
            .article-read-info {
                font-size: 0;
            }
            .article-read-info > * {
                font-size: 13px;
            }

            /* 隐藏侧边栏中包含评论图标的整个工具项 */
            .side-toolbar .toolbar-item:has(.icon-comment) {
                display: none !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);

        //文集页面 "xx次阅读"
        const cleanStrictly = () => {
            const candidates = document.querySelectorAll('.desc');

            candidates.forEach(container => {
                const subDivs = Array.from(container.querySelectorAll('div'));
                
                const hasColumnInfo = subDivs.some(d => d.textContent.includes('篇专栏'));
                const hasWordCount = subDivs.some(d => d.textContent.includes('个字'));
                
                if (hasColumnInfo || hasWordCount) {
                    subDivs.forEach(div => {
                        if (/^\d+次阅读$/.test(div.textContent.trim())) {
                            div.remove();
                        }
                    });
                }
            });
        };

        const observer = new MutationObserver((mutations) => {
            for (let mutation of mutations) {
                if (mutation.addedNodes.length) {
                    cleanStrictly();
                    break; 
                }
            }
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true
        });
    }

    // 音频页
    if (window.location.pathname.includes('/audio/')) {
        const hideNumbers = () => {
            // 检索所有包含数字的 div 并隐藏
            const shareDivs = document.querySelectorAll('.song-share > div');
            shareDivs.forEach(div => {
                if (div.style.display !== 'none') {
                    div.style.display = 'none';
                }
            });
        };

        // 1. 立即执行一次
        hideNumbers();

        // 2. 动态监听后续加载的内容
        const observer = new MutationObserver((mutations) => {
            hideNumbers();
        });

        // 开始监听 body 及其子元素的变化
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // 动态页
    if(window.location.hostname == "t.bilibili.com" || window.location.pathname.includes("/opus/")){
        observeAndApplyStyle('a.bili-user-profile-view__info__uname',{});
        observeAndApplyStyle('div.bili-dyn-my-info__stats',{display:'flex',justifyContent:'space-around'});
        observeAndRemoveClass('span.bili-dyn-title__text','normal-vip-color');
        observeAndAddClass('span.bili-dyn-title__text','default');
        observeAndApplyStyle('div.opus-module-author__name',{color:'var(--text1)'});

        observeAndExecute('div.opus-module-author__pub__text', (el) => {
            if (el.textContent.includes('浏览')) {
                el.textContent = el.textContent.replace(/\s?\d+浏览/g, '').trim();
            }
        });

        observeAndExecute('div.b-avatar__layer.center[data-layer-tag="AVATAR_LAYER"]', (el) => {
            //去除了头像框的头像
            if(el.style.width == '37.776px'){
                el.style.width = '48px';
                el.style.height = '48px';
            }

            //某些特殊的超大头像
            if(el.style.width == '76.8px'){
                el.style.width = '60px';
                el.style.height = '60px';
            }
        });
    }

    //话题页
    if(window.location.pathname.includes("/topic/")){
        observeAndRemoveClass('span.bili-dyn-title__text','normal-vip-color');
        observeAndApplyStyle('a.bili-user-profile-view__info__uname',{})
    }



    // ==== 顶部栏功能 ====
    function removeAvatarPanelFans() {
        const texts = document.querySelectorAll("div.count-text");
        if(!texts) return;
        texts.forEach(text => {
            const countBox = text.parentElement;
            const panel = countBox?.parentElement;
            if (text.textContent.trim() == "粉丝" && countBox && panel) {
                countBox.style.setProperty('display', 'none', 'important');
                panel.style.display = 'flex';
                panel.style.justifyContent = 'space-around';
            }
        })
    }

    function startHeaderObserver() {
        if (!document.body) {
            setTimeout(startHeaderObserver, 10);
            return;
        }

        removeAvatarPanelFans();

        const observer = new MutationObserver(removeAvatarPanelFans);
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // 延后到 DOMContentLoaded，避免在 HTML 解析阶段监听全页面 DOM 变化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startHeaderObserver, { once: true });
    } else {
        startHeaderObserver();
    }
    // ====        ====

    
    
    // 直播间聊天框彩色背景/彩色名字/彩色名字/特殊弹幕移除功能
    function removeChatColors() {
        // 查找所有带彩色背景的聊天项
        const colorfulChats = document.querySelectorAll('.chat-item.danmaku-item.has-bubble');
        
        colorfulChats.forEach(chat => {
            // 移除 style 属性以去掉背景颜色
            if (chat.hasAttribute('style')) {
                chat.removeAttribute('style');
            }
        });

        //移除用户名字颜色
        const userNames = document.querySelectorAll('span.user-name.v-middle.pointer.open-menu');
        userNames.forEach(name => {
            if(name.style.color !== '#ffffff'){
                name.setAttribute('style', '');
            }
        })



        //修改特殊弹幕
        const regularDanmakuClassname = 'bili-danmaku-x-dm bili-danmaku-x-roll bili-danmaku-x-show';
        // 标准弹幕style
        const regularDanmakuStyle = `--opacity: 1; --fontSize: 25px; --fontFamily: SimHei, "Microsoft JhengHei", Arial, Helvetica, sans-serif; --fontWeight: bold; --color: #ffffff; --textShadow: 1px 0 1px #000000,0 1px 1px #000000,0 -1px 1px #000000,-1px 0 1px #000000; --display: none; --offset: 1275px; --translateX: -1387px; --duration: 9.5s; --top: 0px;`;
        const whiteColorHex = '#ffffff';
        const MAX_TOP_PIXELS = 200; // 特殊弹幕替换滚动顶部随机距离范围上限
        const MIN_TOP_PIXELS = 0;   // 特殊弹幕替换滚动顶部随机距离范围下限
        // 所有不需要处理（非特殊弹幕）的类名集合
        const standardClassnames = new Set([
            regularDanmakuClassname,
            'bili-danmaku-x-dm bili-danmaku-x-roll',    // preparingDanmakuClassname
            'bili-danmaku-x-dm',                       // offScreenDanmakuClassname
            'bili-danmaku-x-dm-rotate',                // danmakuRotateClassname
            'bilibili-combo-danmaku-container'         // comboDanmakucontainerClassname
        ]);

        const danmakuContainer = document.querySelector('.danmaku-item-container');
        if (!danmakuContainer) return;

        const danmakus = danmakuContainer.childNodes;

        danmakus.forEach(danmaku => {
            if (danmaku.nodeType !== 1 || !danmaku.style) return; 

            const currentClassName = danmaku.className;
            const isStandardClass = standardClassnames.has(currentClassName);
            const currentColor = danmaku.style.getPropertyValue('--color').trim();

            //修改非白色弹幕的颜色
            if (isStandardClass && currentColor !== whiteColorHex) {
                //console.log(`[Bilibili纯粹化-调试] [滚动非白色弹幕] ${danmaku.textContent}, 类名:${currentClassName}, 颜色:${currentColor}`);
                // 修改颜色
                danmaku.style.setProperty('--color', whiteColorHex);
            }

            //修改非滚动弹幕的类型
            if (!isStandardClass) {
                //console.log(`[Bilibili纯粹化-调试] [非滚动弹幕] ${danmaku.textContent}, 原始类名:${currentClassName}, 颜色:${currentColor}`);
                // 修改类名并给予随机顶部距离
                danmaku.className = regularDanmakuClassname;
                danmaku.setAttribute('style',regularDanmakuStyle);
            const randomTop = getRandomInt(MIN_TOP_PIXELS, MAX_TOP_PIXELS);
                danmaku.style.setProperty('--top', `${randomTop}px`);
            }
        });
    }

    // 监听直播间聊天框的动态变化
    function initLiveChatObserver() {
        // 等待聊天框容器加载
        const checkChatContainer = setInterval(() => {
            const chatContainer = document.querySelector('#chat-items');
            
            if (chatContainer) {
                clearInterval(checkChatContainer);
                
                // 处理已存在的彩色背景/彩色名字/彩色名字/特殊弹幕
                removeChatColors();
                
                // 监听新增的聊天消息
                const observer = new MutationObserver((mutations) => {
                    mutations.forEach((mutation) => {
                        if (mutation.addedNodes.length > 0) {
                            removeChatColors();
                        }
                    });
                });
                
                observer.observe(chatContainer, {
                    childList: true,
                    subtree: true
                });
                
                console.log('[Bilibili纯粹化] 直播间聊天净化已启用');
            }
        }, 500);
        
        // 10秒后停止检查（避免无限循环）
        setTimeout(() => clearInterval(checkChatContainer), 10000);
    }

    // 直播页聊天框占比平衡(去除brush-prompt即进场提示)
    function fixLiveChatBrushPrompt(){
        const targetNode = document.getElementById('chat-history-list');

        if (!targetNode) {
            return;
        }

        const removeTargetClass = () => {
            if (targetNode.classList.contains('with-brush-prompt')) {
                targetNode.classList.remove('with-brush-prompt');
            }
        };

        removeTargetClass();

        const observer = new MutationObserver((mutationsList) => {
            for (const mutation of mutationsList) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    removeTargetClass();
                }
            }
        });

        observer.observe(targetNode, { attributes: true });
    }

    // 直播页功能
    if (window.location.hostname === 'live.bilibili.com') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initLiveChatObserver);
            document.addEventListener('DOMContentLoaded', fixLiveChatBrushPrompt);
        } else {
            initLiveChatObserver();
            fixLiveChatBrushPrompt()
        }

        observeAndRemoveClass('span.bili-dyn-title__text', 'normal-vip-color');
        observeAndAddClass('span.bili-dyn-title__text', 'default');
        observeAndApplyStyle('a.bili-user-profile-view__info__uname',"");
    }

    //直播间首页播放器删除
    function removeVideoOnly() {
        const observer = new MutationObserver(() => {
            const playerCtnr = document.querySelector('.player-ctnr.p-relative.over-hidden.dp-i-block.v-top.t-left');
         if (playerCtnr) {
              const video = playerCtnr.querySelector('video');
             if (video) {
                 video.remove();
                    console.log('[Bilibili纯粹化] 已删除 video');
                    observer.disconnect(); // 删除后停止监控
            }
        }
    });
    
     observer.observe(document.documentElement, {
          childList: true,
          subtree: true
    });
    }

    if (window.location.hostname === 'live.bilibili.com' && 
       window.location.pathname === '/') {
       removeVideoOnly();
    }

    // 直播分区页横幅样式修改
    function modifyBannerClass() {
        const observer = new MutationObserver(() => {
            const banners = document.querySelectorAll('div.index_flip-view_R276P.index_banner_bPw9q');
            
            banners.forEach(banner => {
                // 检查是否已经添加了目标 class
                if (!banner.classList.contains('index_no_pic_TF1Ph') || 
                    !banner.classList.contains('bg-bright-filter')) {
                    banner.className = 'index_flip-view_R276P index_banner_bPw9q index_no_pic_TF1Ph bg-bright-filter';
                    console.log('[Bilibili纯粹化] 已修改横幅 class');
                }
            });
        });
        
        // 开始监听
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class']
        });
        
        console.log('[Bilibili纯粹化] 直播横幅样式修改已启用');
    }

    // 在直播分区页面启用横幅样式修改
    if (window.location.hostname === 'live.bilibili.com'  &&  
        (window.location.pathname.includes('/p/')   ||
        //谁设计的这分区规范？？？
        //英雄联盟分区
         window.location.pathname.includes('/lol/') ||
        //吃鸡行动分区
         window.location.pathname.includes('/area/'))) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', modifyBannerClass);
        } else {
            modifyBannerClass();
        }
    }

    // 搜索框推荐关键字修改
    function modifySearchInput() {
        // 配置：
        const searchConfig = {
            //包含<input>的div
            containerClasses: [
                'nav-search-content',
                'search-input-wrap.flex_between',
                'p-relative.search-bar.over-hidden.border-box.t-nowrap',
                'nav-search'
            ],
            placeholder: '输入关键字搜索',
            removeTitle: true
        };

        // 构建选择器字符串
        const selectors = searchConfig.containerClasses.map(cls => {
            const selector = cls.split('.').join('.');
            return `.${selector} input`;
        }).join(', ');

        const observer = new MutationObserver(() => {
            const inputs = document.querySelectorAll(selectors);
            
            inputs.forEach(input => {
                // 修改 placeholder
                if (input.placeholder !== searchConfig.placeholder) {
                    input.placeholder = searchConfig.placeholder;
                    //console.log('[Bilibili纯粹化] 已修改搜索框 placeholder');
                }
                
                // 删除 title 属性
                if (searchConfig.removeTitle && input.hasAttribute('title')) {
                    input.removeAttribute('title');
                    //console.log('[Bilibili纯粹化] 已删除搜索框 title 属性');
                }
            });
        });
        
        // 开始监听
        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['placeholder', 'title']
        });
        
        console.log('[Bilibili纯粹化] 搜索框修改功能已启用');
    }

    // 启用搜索框推荐关键字修改功能
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', modifySearchInput);
    } else {
        modifySearchInput();
    }


    // 隐藏搜索页广告视频 + 模糊视频封面功能
    function removeSearchPageAdVideo() {
        const hiddenVideos = new Set(); // 记录已隐藏的视频
        const blurredCovers = new Set(); // 记录已添加模糊遮罩的封面
        const unblurredCovers = new Set(); // 记录用户已手动显示的封面
        let isCoversBLurred = true; // 封面模糊开关，默认开启（仅本次页面有效，不持久化）
        const HIDE_COURSE_STORAGE_KEY = 'bp_search_hide_course_cards';

        // 读取/保存“隐藏所有课程视频卡片”开关（默认开启）
        function loadHideCourseSetting() {
            try {
                const stored = window.localStorage.getItem(HIDE_COURSE_STORAGE_KEY);
                if (stored === null) return true;
                return stored !== 'false';
            } catch (e) {
                return true;
            }
        }

        function saveHideCourseSetting(enabled) {
            try {
                window.localStorage.setItem(HIDE_COURSE_STORAGE_KEY, enabled ? 'true' : 'false');
            } catch (e) {}
        }

        let hideCourseVideosEnabled = loadHideCourseSetting(); // 隐藏课程视频卡片，默认开启且持久化
        const pendingVideos = new Set(); // 可能的算法推荐视频
        const allRequestInstances = new Set(); // 发起的网络请求
        let currentSearchKeyword = "";
        const URL_CHANGE_EVENT = 'bp-url-change'; // 自定义的url更新事件
        let lastHref = location.href; // 变更前url存储
        let searchGeneration = 0; // 搜索状态代际，防止旧请求回调影响新搜索

        // 包裹原生 pushState / replaceState 调用后手动派发事件
        function wrapHistoryMethod(type) {
            const orig = history[type];
            return function () {
                const ret = orig.apply(this, arguments);
                // 派发事件
                window.dispatchEvent(new Event(URL_CHANGE_EVENT));
                return ret;
            };
        }
        history.pushState = wrapHistoryMethod('pushState');
        history.replaceState = wrapHistoryMethod('replaceState');

        // 监听浏览器前进/后退
        window.addEventListener('popstate', function () {
            window.dispatchEvent(new Event(URL_CHANGE_EVENT));
        });

        // url变更后行为
        function handleUrlChange() {
            if (location.href === lastHref) return; // 防止重复处理
            lastHref = location.href;
            searchGeneration++;
            //console.log("url变啦!")
            if (allRequestInstances.size >= 1) {
                allRequestInstances.forEach(requestInstance => {
                    try {
                        requestInstance.abort();
                    } catch (e) {}
                    console.log("[Bilibili纯粹化] 已停止之前的网络请求");
                });
            }
            allRequestInstances.clear();

            // 清空状态，等待 DOM/页面数据更新后按新关键词重新判定
            // 旧卡片保持隐藏，避免新关键词下未判定的旧结果短暂露出
            hiddenVideos.clear();
            pendingVideos.clear();
            document.querySelectorAll('.video-list > *').forEach(video => {
                video.removeAttribute('data-checked');
                video.removeAttribute('data-bp-search-resolved');
            });
        }

        // 当视频被添加到 pendingVideos 时，触发 pendingVideoAdded 事件
        function addPendingVideo(video) {
            if (!pendingVideos.has(video)) {
                pendingVideos.add(video);
                document.dispatchEvent(new Event('pendingVideoAdded')); // 触发事件
            }
        }

        // ---------- 搜索页相关性判断辅助（调试模式：控制台设置 window.__BP_DEBUG_SEARCH__ = true） ----------
        const SEARCH_FIELD_WEIGHTS = {
            title: 1,
            tags: 0.9,
            description: 0.6,
            author: 0.4,
            category: 0.35,
            bio: 0.3
        };
        const SEARCH_HIT_COLUMN_FIELDS = {
            title: 'title',
            tag: 'tags',
            tags: 'tags',
            description: 'description',
            author: 'author',
            uname: 'author',
            cate_name: 'category',
            typename: 'category',
            bio: 'bio'
        };
        const CJK_CHAR_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/;
        const LATIN_DIGIT_CHAR_RE = /[A-Za-z0-9]/;

        function isSearchDebugEnabled() {
            try {
                return !!(
                    (typeof unsafeWindow !== 'undefined' && unsafeWindow.__BP_DEBUG_SEARCH__) ||
                    (typeof window !== 'undefined' && window.__BP_DEBUG_SEARCH__)
                );
            } catch (e) {
                return false;
            }
        }

        function searchDebug(reason, detail) {
            if (!isSearchDebugEnabled()) return;
            try {
                console.log(`[Bilibili纯粹化-调试][搜索] ${reason}`, detail || '');
            } catch (e) {}
        }

        function getCurrentSearchKeyword() {
            try {
                return new URL(window.location.href).searchParams.get('keyword') || '';
            } catch (e) {
                return '';
            }
        }

        function stripHtml(str) {
            return String(str == null ? '' : str).replace(/<[^>]*>/g, ' ');
        }

        function cleanText(str) {
            return String(str == null ? '' : str).replace(/\s+/g, ' ').trim();
        }

        function normalizeCompact(str) {
            return stripHtml(str)
                .normalize('NFKC')
                .toLowerCase()
                .replace(/[\u200b-\u200d\ufeff]/g, '')
                .replace(/[\s\-_]+/g, '');
        }

        function splitByScript(str) {
            const runs = [];
            let currentType = null;
            let currentText = '';
            const flush = () => {
                if (currentText) runs.push({ type: currentType, text: currentText });
                currentText = '';
                currentType = null;
            };
            for (const ch of String(str || '')) {
                let type = null;
                if (CJK_CHAR_RE.test(ch)) type = 'cjk';
                else if (LATIN_DIGIT_CHAR_RE.test(ch)) type = 'latin';
                if (!type) {
                    flush();
                    continue;
                }
                if (type !== currentType) {
                    flush();
                    currentType = type;
                }
                currentText += ch;
            }
            flush();
            return runs;
        }

        let zhWordSegmenter = null;
        try {
            if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
                zhWordSegmenter = new Intl.Segmenter('zh', { granularity: 'word' });
            }
        } catch (e) {
            zhWordSegmenter = null;
        }

        function segmentCjkText(text) {
            const raw = cleanText(text);
            if (!raw) return [];
            // 过短的中文串不再拆分
            if (raw.length <= 2) return [raw];

            // 仅用于生成子词的虚词清理，不影响整串 phrase 匹配
            const cleaned = raw.replace(/[的了和与之在是呀啊吗呢吧哦么]/g, '');
            const source = cleaned.length >= 2 ? cleaned : raw;

            let segments = [];
            if (zhWordSegmenter) {
                try {
                    for (const seg of zhWordSegmenter.segment(source)) {
                        if (seg && seg.isWordLike && seg.segment) {
                            segments.push(seg.segment);
                        }
                    }
                } catch (e) {
                    segments = [];
                }
            }

            const words = [];
            let singleBuffer = '';
            const flushSingles = () => {
                if (singleBuffer.length >= 2) {
                    words.push(singleBuffer);
                    // 连续单字过长时补充二字片段
                    if (singleBuffer.length > 2) {
                        for (let i = 0; i < singleBuffer.length - 1; i++) {
                            words.push(singleBuffer.slice(i, i + 2));
                        }
                    }
                }
                singleBuffer = '';
            };

            for (const part of segments) {
                if (part.length === 1) {
                    singleBuffer += part;
                } else {
                    flushSingles();
                    words.push(part);
                }
            }
            flushSingles();

            if (!words.length) {
                for (let i = 0; i < source.length - 1; i++) {
                    words.push(source.slice(i, i + 2));
                }
            }
            return words;
        }

        function addLatinWordTokens(runText, tokenSet) {
            const text = String(runText || '');
            if (!text) return;
            const lowerWhole = text.toLowerCase();
            if (lowerWhole) tokenSet.add(lowerWhole);
            const split = text
                .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
                .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
                .replace(/([A-Za-z])([0-9])/g, '$1 $2')
                .replace(/([0-9])([A-Za-z])/g, '$1 $2');
            split.split(/[^A-Za-z0-9]+/).forEach(part => {
                const p = part.toLowerCase();
                if (p) tokenSet.add(p);
            });
        }

        function makeField(text) {
            const cleaned = cleanText(stripHtml(text));
            if (!cleaned) return null;
            const tokens = new Set();
            splitByScript(cleaned).forEach(run => {
                if (run.type === 'latin') addLatinWordTokens(run.text, tokens);
            });
            return {
                raw: cleaned,
                compact: normalizeCompact(cleaned),
                tokens
            };
        }

        function buildQueryTerms(keyword) {
            const raw = cleanText(keyword);
            const terms = [];
            const seen = new Set();
            const addTerm = (text, kind) => {
                const compact = normalizeCompact(text);
                if (!compact || seen.has(compact)) return;
                seen.add(compact);
                terms.push({
                    raw: cleanText(text),
                    compact,
                    kind,
                    hasCJK: CJK_CHAR_RE.test(compact)
                });
            };

            if (!raw) return terms;
            addTerm(raw, 'phrase');

            if (/\s/.test(raw)) {
                raw.split(/\s+/).filter(Boolean).forEach(part => addTerm(part, 'word'));
                return terms;
            }

            const runs = splitByScript(raw);
            const hasCjk = runs.some(run => run.type === 'cjk');
            const hasLatin = runs.some(run => run.type === 'latin');

            if (hasCjk) {
                runs.forEach(run => {
                    if (run.type === 'cjk') {
                        segmentCjkText(run.text).forEach(word => addTerm(word, 'cjk'));
                    } else if (run.type === 'latin') {
                        addTerm(run.text, 'latin');
                    }
                });
            } else if (hasLatin) {
                // 纯英文/数字：整串已经作为 phrase 加入
            }
            return terms;
        }

        function fieldMatchesTerm(field, term) {
            if (!field || !field.compact || !term) return false;
            const t = term.compact;
            if (term.hasCJK) {
                return field.compact.includes(t) || field.tokens.has(t);
            }
            if (field.tokens.has(t)) return true;
            if (t.length >= 3 && field.compact.includes(t)) return true;
            return false;
        }

        function evaluateSearchRelevance(keyword, meta) {
            const terms = buildQueryTerms(keyword);
            const matched = [];
            const fieldNames = ['title', 'tags', 'description', 'author', 'category', 'bio'];
            const fields = {};
            fieldNames.forEach(name => {
                fields[name] = makeField(meta && meta[name]);
            });

            if (terms.length) {
                fieldNames.forEach(name => {
                    const field = fields[name];
                    if (!field) return;
                    terms.forEach(term => {
                        if (fieldMatchesTerm(field, term)) {
                            matched.push({
                                field: name,
                                term: term.raw,
                                kind: term.kind,
                                weight: SEARCH_FIELD_WEIGHTS[name] || 0.3
                            });
                        }
                    });
                });
            }

            const rawHitColumns = Array.isArray(meta && meta.hitColumns)
                ? meta.hitColumns.filter(Boolean)
                : [];
            const hitColumns = rawHitColumns.filter(name => !!SEARCH_HIT_COLUMN_FIELDS[name]);
            const hasHighlight = !!(meta && meta.highlighted);
            const matchedFields = new Set(matched.map(item => item.field));
            const hasVerifiedHitColumn = hitColumns.some(name => matchedFields.has(SEARCH_HIT_COLUMN_FIELDS[name]));
            // 搜索页内置数据标记的真实命中列（title/tag/description/author/cate_name 等）作为强相关性信号
            const keep = hasHighlight || hitColumns.length > 0 || matched.length > 0;

            let reason = 'HIDE_NO_RELEVANCE';
            if (hasHighlight) reason = 'KEEP_TITLE_HIGHLIGHT';
            else if (hitColumns.length > 0) reason = 'KEEP_HIT_COLUMNS';
            else if (matched.length > 0) reason = 'KEEP_FIELD_MATCH';

            return {
                keep,
                reason,
                matched,
                hitColumns,
                hitColumnsVerified: hasVerifiedHitColumn,
                highlighted: hasHighlight,
                terms: terms.map(t => t.raw),
                score: matched.reduce((sum, item) => sum + item.weight, 0)
            };
        }

        function getCardTitleEl(video) {
            return video.querySelector('.bili-video-card__info--tit');
        }

        function getCardTitleText(video) {
            const el = getCardTitleEl(video);
            return el ? cleanText(el.textContent) : '';
        }

        function getCardAuthorText(video) {
            const el = video.querySelector('.bili-video-card__info--author');
            return el ? cleanText(el.textContent) : '';
        }

        function getCardHighlight(video) {
            const el = getCardTitleEl(video);
            if (!el) return false;
            const marks = el.querySelectorAll('em.keyword, .keyword');
            for (const mark of marks) {
                if (cleanText(mark.textContent)) return true;
            }
            return false;
        }

        function resolveAllowedUrl(href) {
            try {
                const url = new URL(href, location.href);
                if (url.hostname === 'm.bilibili.com') url.hostname = 'www.bilibili.com';
                if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
                if (url.hostname !== 'www.bilibili.com' && url.hostname !== 'live.bilibili.com') return '';
                return url.href;
            } catch (e) {
                return '';
            }
        }

        function getCardIdentity(video) {
            const identity = { bvid: '', roomId: '', cheeseId: '', videoUrl: '' };
            let firstAllowed = '';
            let bvidUrl = '';
            let liveUrl = '';
            let cheeseUrl = '';
            const anchors = Array.from(video.querySelectorAll('a[href]'));
            for (const anchor of anchors) {
                const href = anchor.href || anchor.getAttribute('href') || '';
                if (!href) continue;
                const absolute = resolveAllowedUrl(href);
                if (!absolute) continue;
                if (!firstAllowed) firstAllowed = absolute;

                const bvMatch = absolute.match(/\/video\/(BV[0-9A-Za-z]+)/);
                if (bvMatch && !identity.bvid) {
                    identity.bvid = bvMatch[1];
                    if (!bvidUrl) bvidUrl = absolute;
                }
                const liveMatch = absolute.match(/live\.bilibili\.com\/(\d+)/);
                if (liveMatch && !identity.roomId) {
                    identity.roomId = liveMatch[1];
                    if (!liveUrl) liveUrl = absolute;
                }
                const cheeseMatch = absolute.match(/cheese\/play\/ss(\d+)/);
                if (cheeseMatch && !identity.cheeseId) {
                    identity.cheeseId = cheeseMatch[1];
                    if (!cheeseUrl) cheeseUrl = absolute;
                }
            }
            identity.videoUrl = bvidUrl || liveUrl || cheeseUrl || firstAllowed;
            return identity;
        }

        //根据视频元素构建视频URL
        function buildUrlForTags(video) {
            return getCardIdentity(video).videoUrl || '';
        }

        function getPagePinia() {
            try {
                if (typeof unsafeWindow !== 'undefined' && unsafeWindow.__pinia) return unsafeWindow.__pinia;
            } catch (e) {}
            try {
                if (typeof window !== 'undefined' && window.__pinia) return window.__pinia;
            } catch (e) {}
            return null;
        }

        function isPiniaAdItem(item) {
            if (!item || typeof item !== 'object') return false;
            const type = String(item.type || '');
            if (/^video_ad/.test(type)) return true;
            const biz = item.biz_data;
            if (biz && typeof biz === 'object') {
                if (biz.ad_content || Number(biz.is_ad_loc) === 1) return true;
            }
            return false;
        }

        function makeTitleAuthorKey(title, author) {
            const t = normalizeCompact(title);
            const a = normalizeCompact(author);
            if (!t && !a) return '';
            return `${t}|${a}`;
        }

        function normalizePiniaItem(item) {
            const rawTitle = String(item && item.title || '');
            const title = cleanText(stripHtml(rawTitle));
            const author = cleanText(item && (item.author || item.uname) || '');
            const rawTags = item && item.tag;
            const tags = cleanText(Array.isArray(rawTags) ? rawTags.join(',') : (rawTags || ''));
            const description = cleanText(item && item.description || '');
            const category = cleanText([
                item && item.cate_name,
                item && item.typename
            ].filter(Boolean).join(' '));
            const hitColumns = Array.isArray(item && item.hit_columns)
                ? item.hit_columns.filter(Boolean)
                : [];
            const highlighted = /<em[^>]*class=["'][^"']*\bkeyword\b/i.test(rawTitle) ||
                /<em[^>]*\bkeyword\b/i.test(rawTitle);
            return {
                bvid: String(item && item.bvid || ''),
                type: String(item && item.type || ''),
                id: item && item.id != null ? String(item.id) : '',
                roomid: item && item.roomid ? String(item.roomid) : '',
                arcurl: String(item && item.arcurl || ''),
                title,
                rawTitle,
                tags,
                description,
                category,
                author,
                hitColumns,
                highlighted,
                isAd: isPiniaAdItem(item)
            };
        }

        let piniaIndexCache = null;

        function getPiniaResultState(pinia) {
            try {
                const response = pinia && pinia.searchResponse && pinia.searchResponse.searchAllResponse;
                const result = response && response.result;
                if (!response || !Array.isArray(result)) return null;
                const firstGroup = result.find(group => group && Array.isArray(group.data) && group.data.length);
                const firstItem = firstGroup ? firstGroup.data[0] : null;
                const signature = [
                    response.seid != null ? String(response.seid) : '',
                    response.numResults != null ? String(response.numResults) : '',
                    result.length,
                    result.map(group => group && Array.isArray(group.data) ? group.data.length : 0).join('.'),
                    firstItem ? String(firstItem.bvid || firstItem.id || '') : '',
                    firstItem ? String(firstItem.title || '') : ''
                ].join('|');
                return { result, signature };
            } catch (e) {
                return null;
            }
        }

        function buildPiniaIndex(result, keyword) {
            const index = {
                keyword,
                byBvid: new Map(),
                byRoomId: new Map(),
                byCheeseId: new Map(),
                byTitleAuthor: new Map()
            };
            if (!Array.isArray(result)) return index;

            result.forEach(group => {
                const data = group && Array.isArray(group.data) ? group.data : [];
                data.forEach(item => {
                    if (!item || typeof item !== 'object') return;
                    const meta = normalizePiniaItem(item);
                    if (!meta.title && !meta.bvid && !meta.isAd && !meta.id) return;
                    if (meta.bvid) index.byBvid.set(meta.bvid, meta);
                    const roomId = meta.roomid || (meta.type === 'live_room' ? meta.id : '');
                    if (roomId) index.byRoomId.set(roomId, meta);
                    if (meta.type === 'ketang' && meta.id) index.byCheeseId.set(meta.id, meta);
                    const key = makeTitleAuthorKey(meta.title, meta.author);
                    if (key) index.byTitleAuthor.set(key, meta);
                });
            });
            return index;
        }

        function getPiniaIndex(keyword) {
            const pinia = getPagePinia();
            if (!pinia) return null;
            const state = getPiniaResultState(pinia);
            if (!state) return null;
            if (!piniaIndexCache || piniaIndexCache.pinia !== pinia || piniaIndexCache.signature !== state.signature) {
                piniaIndexCache = {
                    pinia,
                    signature: state.signature,
                    keyword,
                    index: buildPiniaIndex(state.result, keyword)
                };
            }
            // 同一份搜索响应只对应构建索引时的关键词；URL 已变化但响应尚未更新时暂不信任旧数据
            if (piniaIndexCache.keyword !== keyword) return null;
            return piniaIndexCache.index;
        }

        function getPiniaMetadata(video, keyword) {
            const index = getPiniaIndex(keyword);
            if (!index) return null;
            const identity = getCardIdentity(video);
            let meta = null;
            if (identity.bvid) meta = index.byBvid.get(identity.bvid) || null;
            if (!meta && identity.roomId) meta = index.byRoomId.get(identity.roomId) || null;
            if (!meta && identity.cheeseId) meta = index.byCheeseId.get(identity.cheeseId) || null;
            if (!meta) {
                const key = makeTitleAuthorKey(getCardTitleText(video), getCardAuthorText(video));
                if (key) meta = index.byTitleAuthor.get(key) || null;
            }
            return meta;
        }

        function mergeCardMetadata(video, piniaMeta) {
            const domTitle = getCardTitleText(video);
            const domAuthor = getCardAuthorText(video);
            const domHighlighted = getCardHighlight(video);
            return {
                title: (piniaMeta && piniaMeta.title) || domTitle,
                tags: (piniaMeta && piniaMeta.tags) || '',
                description: (piniaMeta && piniaMeta.description) || '',
                author: (piniaMeta && piniaMeta.author) || domAuthor,
                category: (piniaMeta && piniaMeta.category) || '',
                bio: '',
                hitColumns: (piniaMeta && piniaMeta.hitColumns) || [],
                highlighted: domHighlighted || !!(piniaMeta && piniaMeta.highlighted),
                isAd: !!(piniaMeta && piniaMeta.isAd)
            };
        }

        function getMetaContent(doc, selector) {
            const el = doc.querySelector(selector);
            return el ? cleanText(el.getAttribute('content') || '') : '';
        }

        function cleanVideoPageKeywords(keywordsText) {
            if (!keywordsText) return '';
            const boilerplate = new Set(['哔哩哔哩', 'bilibili', 'b站', '弹幕']);
            return keywordsText
                .split(/[,，]/)
                .map(s => cleanText(s))
                .filter(Boolean)
                .filter(s => !boilerplate.has(s.toLowerCase()))
                .join(',');
        }

        function cleanVideoPageDescription(descriptionText) {
            if (!descriptionText) return '';
            return cleanText(descriptionText.replace(/[，,]\s*视频播放量[\s\S]*$/, ''));
        }

        function extractInitialStateTags(doc) {
            const tags = [];
            const scripts = doc.querySelectorAll('script');
            for (const script of scripts) {
                const text = script.textContent || '';
                if (!text.includes('tag_name')) continue;
                const re = /"tag_name"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
                let match;
                while ((match = re.exec(text))) {
                    let value = match[1];
                    try {
                        value = JSON.parse(`"${value}"`);
                    } catch (e) {}
                    if (value) tags.push(value);
                }
                if (tags.length) break;
            }
            return tags;
        }

        function extractVideoPageMetadata(doc) {
            const rawTitle = getMetaContent(doc, 'meta[property="og:title"]') ||
                getMetaContent(doc, 'meta[name="title"]') ||
                getMetaContent(doc, 'meta[itemprop="name"]') ||
                cleanText(doc.title || '');
            const title = rawTitle.replace(/_哔哩哔哩_bilibili$/, '');
            const metaKeywords = getMetaContent(doc, 'meta[name="keywords"]') ||
                getMetaContent(doc, 'meta[itemprop="keywords"]');
            const metaDescription = getMetaContent(doc, 'meta[name="description"]');
            const metaAuthor = getMetaContent(doc, 'meta[name="author"]');
            const descEl = doc.querySelector('.video-desc-container .basic-desc-info, .basic-desc-info, span.desc-info-text');
            const description = cleanText(descEl ? descEl.textContent : '') || cleanVideoPageDescription(metaDescription);
            const bioEl = doc.querySelector('.up-description.up-detail-bottom');
            const bio = bioEl ? cleanText(bioEl.getAttribute('title') || bioEl.textContent || '') : '';
            const stateTags = extractInitialStateTags(doc);
            const tags = [cleanVideoPageKeywords(metaKeywords), stateTags.join(',')].filter(Boolean).join(',');
            return {
                title,
                tags,
                description,
                author: metaAuthor,
                bio,
                hitColumns: [],
                highlighted: false
            };
        }

        // 隐藏广告视频/推送视频
        function hideAdVideos(container) {
            if (!container) return;

            const currentUrl = new URL(window.location.href);
            const rawKeyword = currentUrl.searchParams.get('keyword');
            if (!rawKeyword) return;
            currentSearchKeyword = rawKeyword;

            const videos = container.querySelectorAll(':scope > *');
            videos.forEach(video => {
                // 隐藏广告视频（页面 DOM 标记）
                if (hiddenVideos.has(video)) return;
                const adFeedbackEntry = video.querySelector('.ad-feedback-entry');
                if (adFeedbackEntry) {
                    video.style.display = 'none';
                    video.dataset.bpHiddenByUs = 'true';
                    hiddenVideos.add(video);
                    console.log('[Bilibili纯粹化] 已隐藏一个广告视频');
                    searchDebug('hide-ad-dom', { keyword: rawKeyword, title: getCardTitleText(video) });
                    return;
                }

                if (pendingVideos.has(video)) return;

                const piniaMeta = getPiniaMetadata(video, rawKeyword);
                const merged = mergeCardMetadata(video, piniaMeta);

                // 搜索页内置数据标记为广告时直接隐藏
                if (merged.isAd) {
                    video.style.display = 'none';
                    video.dataset.bpHiddenByUs = 'true';
                    hiddenVideos.add(video);
                    console.log('[Bilibili纯粹化] 已隐藏一个广告视频');
                    searchDebug('hide-ad-pinia', { keyword: rawKeyword, title: merged.title });
                    return;
                }

                // 标题尚未渲染或不是标准视频卡片时，保持原有行为，不在此阶段处理
                if (!merged.title) return;

                const decision = evaluateSearchRelevance(rawKeyword, merged);
                searchDebug('decision', {
                    keyword: rawKeyword,
                    bvid: getCardIdentity(video).bvid,
                    title: merged.title,
                    source: piniaMeta ? 'pinia' : 'dom',
                    keep: decision.keep,
                    reason: decision.reason,
                    matched: decision.matched,
                    terms: decision.terms,
                    hitColumns: decision.hitColumns,
                    hitColumnsVerified: decision.hitColumnsVerified,
                    highlighted: decision.highlighted,
                    tags: merged.tags,
                    description: merged.description ? merged.description.slice(0, 200) : '',
                    author: merged.author,
                    category: merged.category,
                    bio: merged.bio
                });

                if (decision.keep) {
                    // 关键词切换后复用的 old DOM 节点可能需要恢复显示
                    if (video.dataset.bpHiddenByUs === 'true') {
                        video.style.display = '';
                        delete video.dataset.bpHiddenByUs;
                    }
                    return; // 不隐藏
                }

                // 否则视为推荐视频，隐藏
                video.style.display = 'none';
                video.dataset.bpHiddenByUs = 'true';
                hiddenVideos.add(video);
                console.log('[Bilibili纯粹化] 已隐藏一个可能的分析算法推荐视频');

                if (piniaMeta) {
                    // 搜索页内置数据已经完整判断过，无需再请求视频页
                    video.dataset.bpSearchResolved = 'true';
                    searchDebug('hide-resolved-pinia', { keyword: rawKeyword, title: merged.title });
                } else {
                    addPendingVideo(video);
                }
            });
        }

        // 为视频封面添加模糊遮罩
        function addBlurMask(container) {
            if (!container || !isCoversBLurred) return; // 检查开关状态

            const imageWraps = container.querySelectorAll('.bili-video-card__image--wrap');
            imageWraps.forEach(wrap => {
                if (blurredCovers.has(wrap) || unblurredCovers.has(wrap)) return;

                const picture = wrap.querySelector('.v-img.bili-video-card__cover');
                if (!picture) return;

                const searchPageCoverBlurMask = document.createElement('div');
                searchPageCoverBlurMask.className = 'search-cover__mask';

                const searchPageCoverShowButton = document.createElement('button');
                searchPageCoverShowButton.textContent = '显示封面';
                searchPageCoverShowButton.className = 'search-cover__button';

                searchPageCoverBlurMask.addEventListener('mouseenter', () => {
                    searchPageCoverShowButton.classList.add('visible');
                });

                searchPageCoverBlurMask.addEventListener('mouseleave', () => {
                    searchPageCoverShowButton.classList.remove('visible');
                });

                searchPageCoverShowButton.addEventListener('mouseenter', () => {
                    searchPageCoverShowButton.classList.add('mouse-in');
                });

                searchPageCoverShowButton.addEventListener('mouseleave', () => {
                    searchPageCoverShowButton.classList.remove('mouse-in');
                });

                searchPageCoverShowButton.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    searchPageCoverBlurMask.remove();
                    blurredCovers.delete(wrap);
                    unblurredCovers.add(wrap);
                });

                searchPageCoverBlurMask.appendChild(searchPageCoverShowButton);

                if (getComputedStyle(wrap).position === 'static') {
                    wrap.style.position = 'relative';
                }

                wrap.appendChild(searchPageCoverBlurMask);
                blurredCovers.add(wrap);
            });
        }

        // 移除所有模糊遮罩
        function removeAllBlurMasks() {
            const allMasks = document.querySelectorAll('.search-cover__mask');
            allMasks.forEach(mask => {
                const wrap = mask.parentElement;
                mask.remove();
                blurredCovers.delete(wrap);
                unblurredCovers.add(wrap);
            });
            //console.log('[Bilibili纯粹化] 已移除所有模糊遮罩');
        }

        // 判断一个视频卡片是否为课程（课堂）视频卡片
        function isCourseVideoCard(video) {
            if (!video || video.nodeType !== 1) return false;
            if (video.dataset && video.dataset.bpCourseCard === 'true') return true;

            const classList = video.classList;
            if (classList && (
                classList.contains('bili-course-card') ||
                classList.contains('bili-cheese-card') ||
                classList.contains('search-course-card')
            )) return true;

            const dataType = video.getAttribute('data-type') || '';
            if (/ketang|course|cheese/i.test(dataType)) return true;

            // 课程卡片内常见的课堂标签 / 样式类
            if (video.querySelector('.bili-video-card__info--cheese, [class*="cheese"], .course-tag, .course-card-tag')) return true;

            // 页面内置搜索数据（Pinia）中的课程类型
            try {
                const keyword = currentSearchKeyword || getCurrentSearchKeyword();
                const piniaMeta = keyword ? getPiniaMetadata(video, keyword) : null;
                if (piniaMeta) {
                    if (piniaMeta.type === 'ketang') return true;
                    if (piniaMeta.arcurl && /\/cheese\/|\/course\//i.test(piniaMeta.arcurl)) return true;
                }
            } catch (e) {}

            // 链接指向课程（课堂）播放页
            const anchors = video.querySelectorAll('a[href]');
            for (const anchor of anchors) {
                const href = anchor.getAttribute('href') || anchor.href || '';
                if (!href) continue;
                if (/\/cheese\//i.test(href) || /\/course\//i.test(href)) return true;
            }
            return false;
        }

        // 隐藏课程视频卡片（仅在开关开启时生效）
        function hideCourseVideos(container) {
            if (!container) return;
            if (!hideCourseVideosEnabled) {
                restoreCourseVideos(container);
                return;
            }
            const cards = container.querySelectorAll(':scope > *');
            cards.forEach(video => {
                if (!isCourseVideoCard(video)) return;
                if (video.dataset.bpCourseCard !== 'true') {
                    video.dataset.bpCourseCard = 'true';
                    console.log('[Bilibili纯粹化] 已隐藏一个课程视频卡片');
                }
                video.dataset.bpCourseHidden = 'true';
                if (video.style.display !== 'none') {
                    video.style.display = 'none';
                }
            });
        }

        // 恢复被课程隐藏逻辑隐藏的卡片（不影响广告/无关视频隐藏）
        function restoreCourseVideos(root) {
            const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
            scope.querySelectorAll('[data-bp-course-hidden="true"]').forEach(video => {
                delete video.dataset.bpCourseHidden;
                if (video.dataset.bpHiddenByUs !== 'true') {
                    video.style.display = '';
                }
            });
        }

        // 切换课程卡片隐藏开关并持久化
        function setHideCourseVideosEnabled(enabled) {
            hideCourseVideosEnabled = !!enabled;
            saveHideCourseSetting(hideCourseVideosEnabled);
            if (hideCourseVideosEnabled) {
                document.querySelectorAll('.video-list').forEach(videoList => hideCourseVideos(videoList));
            } else {
                restoreCourseVideos(document);
            }
            syncConfigMenuState();
            console.log(`[Bilibili纯粹化] 隐藏所有课程视频卡片已${hideCourseVideosEnabled ? '开启' : '关闭'}`);
        }

        // 创建确认对话框
        function showConfirmDialog(onConfirm, onCancel) {
            const existingOverlay = document.querySelector('.bp-confirm-overlay');
            if (existingOverlay) existingOverlay.remove();

            const dialogOverlay = document.createElement('div');
            dialogOverlay.className = 'bp-confirm-overlay';
            // 使用内联 !important 样式确保遮罩始终铺满视口并让弹窗居中（避免被站点样式覆盖）
            dialogOverlay.style.cssText = 'position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important; width: 100vw !important; height: 100vh !important; box-sizing: border-box !important; margin: 0 !important; padding: 16px !important; display: flex !important; align-items: center !important; justify-content: center !important; z-index: 10080 !important;';

            const dialogBox = document.createElement('div');
            dialogBox.className = 'bp-confirm-dialog';
            dialogBox.setAttribute('role', 'dialog');
            dialogBox.setAttribute('aria-modal', 'true');
            dialogBox.setAttribute('aria-labelledby', 'bp-confirm-title');
            // 弹窗自身也使用内联 !important 固定居中，不依赖父容器布局
            dialogBox.style.cssText = 'position: fixed !important; top: 50% !important; left: 50% !important; right: auto !important; bottom: auto !important; transform: translate(-50%, -50%) !important; margin: 0 !important; z-index: 10081 !important;';

            const body = document.createElement('div');
            body.className = 'bp-confirm-body';

            const title = document.createElement('h3');
            title.id = 'bp-confirm-title';
            title.className = 'bp-confirm-title';
            title.textContent = '关闭视觉防护后，你将直接看到所有封面。';

            const message = document.createElement('p');
            message.className = 'bp-confirm-message';
            message.textContent = '你此刻的观看意图是什么？';

            const buttonGroup = document.createElement('div');
            buttonGroup.className = 'bp-confirm-actions';

            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'bp-confirm-btn bp-confirm-btn-cancel';
            cancelBtn.textContent = '返回';

            const confirmBtn = document.createElement('button');
            confirmBtn.type = 'button';
            confirmBtn.className = 'bp-confirm-btn bp-confirm-btn-confirm';
            confirmBtn.textContent = '我已确认';

            let closed = false;
            const handleKeydown = (e) => {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    closeDialog(onCancel);
                }
            };

            const closeDialog = (afterClose) => {
                if (closed) return;
                closed = true;
                document.removeEventListener('keydown', handleKeydown, true);
                dialogOverlay.classList.remove('show');
                dialogOverlay.classList.add('closing');
                // 点击/确认后立即执行回调，避免等待遮罩动画结束才恢复封面显示
                if (typeof afterClose === 'function') afterClose();
                setTimeout(() => {
                    dialogOverlay.remove();
                }, 200);
            };

            cancelBtn.addEventListener('click', () => closeDialog(onCancel));
            confirmBtn.addEventListener('click', () => closeDialog(onConfirm));

            dialogOverlay.addEventListener('click', (e) => {
                if (e.target === dialogOverlay) closeDialog(onCancel);
            });
            document.addEventListener('keydown', handleKeydown, true);

            buttonGroup.appendChild(cancelBtn);
            buttonGroup.appendChild(confirmBtn);
            body.appendChild(title);
            body.appendChild(message);
            dialogBox.appendChild(body);
            dialogBox.appendChild(buttonGroup);
            dialogOverlay.appendChild(dialogBox);
            (document.body || document.documentElement).appendChild(dialogOverlay);

            requestAnimationFrame(() => {
                dialogOverlay.classList.add('show');
                cancelBtn.focus({ preventScroll: true });
            });
        }

        // 配置菜单开关元素引用
        let configTriggerEl = null;
        let configMenuEl = null;
        let blurConfigSwitchEl = null;
        let courseConfigSwitchEl = null;

        // 同步配置菜单中的开关状态
        function syncConfigMenuState() {
            if (blurConfigSwitchEl) {
                blurConfigSwitchEl.classList.toggle('active', isCoversBLurred);
                blurConfigSwitchEl.setAttribute('aria-checked', String(isCoversBLurred));
            }
            if (courseConfigSwitchEl) {
                courseConfigSwitchEl.classList.toggle('active', hideCourseVideosEnabled);
                courseConfigSwitchEl.setAttribute('aria-checked', String(hideCourseVideosEnabled));
            }
        }

        // 开启封面模糊防护
        function enableBlurProtection() {
            isCoversBLurred = true;
            unblurredCovers.clear();
            document.querySelectorAll('.video-list').forEach(videoList => addBlurMask(videoList));
            syncConfigMenuState();
            console.log('[Bilibili纯粹化] 视觉防护已开启');
        }

        // 关闭封面模糊防护（临时单次关闭，不持久化）
        function disableBlurProtection() {
            isCoversBLurred = false;
            syncConfigMenuState();
            removeAllBlurMasks();
            console.log('[Bilibili纯粹化] 视觉防护已关闭（仅本次页面临时生效）');
        }

        // 将配置菜单定位到触发按钮下方
        function positionConfigMenu() {
            if (!configMenuEl || !configTriggerEl || !configMenuEl.classList.contains('open')) return;
            const triggerRect = configTriggerEl.getBoundingClientRect();
            const menuRect = configMenuEl.getBoundingClientRect();
            const gap = 8;
            const margin = 8;
            let left = triggerRect.right - menuRect.width;
            const maxLeft = window.innerWidth - menuRect.width - margin;
            if (left < margin) left = margin;
            if (left > maxLeft) left = Math.max(margin, maxLeft);
            let top = triggerRect.bottom + gap;
            if (top + menuRect.height > window.innerHeight - margin) {
                const above = triggerRect.top - menuRect.height - gap;
                top = above >= margin ? above : Math.max(margin, window.innerHeight - menuRect.height - margin);
            }
            configMenuEl.style.left = `${Math.round(left)}px`;
            configMenuEl.style.top = `${Math.round(top)}px`;
        }

        function handleConfigOutsideClick(e) {
            if (!configMenuEl || !configMenuEl.classList.contains('open')) return;
            if (configMenuEl.contains(e.target) || (configTriggerEl && configTriggerEl.contains(e.target))) return;
            closeConfigMenu();
        }

        function handleConfigKeydown(e) {
            if (e.key === 'Escape') {
                e.preventDefault();
                closeConfigMenu();
                if (configTriggerEl) configTriggerEl.focus({ preventScroll: true });
            }
        }

        function openConfigMenu() {
            if (!configMenuEl || !configTriggerEl) return;
            syncConfigMenuState();
            configMenuEl.classList.add('open');
            configTriggerEl.classList.add('open');
            configTriggerEl.setAttribute('aria-expanded', 'true');
            positionConfigMenu();
            document.addEventListener('click', handleConfigOutsideClick, true);
            document.addEventListener('keydown', handleConfigKeydown, true);
            window.addEventListener('resize', positionConfigMenu);
            window.addEventListener('scroll', positionConfigMenu, true);
        }

        function closeConfigMenu() {
            if (!configMenuEl || !configTriggerEl) return;
            if (!configMenuEl.classList.contains('open')) return;
            configMenuEl.classList.remove('open');
            configTriggerEl.classList.remove('open');
            configTriggerEl.setAttribute('aria-expanded', 'false');
            document.removeEventListener('click', handleConfigOutsideClick, true);
            document.removeEventListener('keydown', handleConfigKeydown, true);
            window.removeEventListener('resize', positionConfigMenu);
            window.removeEventListener('scroll', positionConfigMenu, true);
        }

        // 创建“搜索页防护配置”菜单（保留原按钮位置）
        function createSearchProtectConfigMenu() {
            // 查找导航栏
            const navBar = document.querySelector('.vui_tabs--nav.vui_tabs--nav-pl0');
            if (!navBar) {
                setTimeout(createSearchProtectConfigMenu, 500);
                return;
            }

            // 检查是否已经添加过
            if (document.querySelector('.bp-config-container')) return;

            // 创建触发按钮容器
            const configContainer = document.createElement('li');
            configContainer.className = 'bp-config-container';

            const triggerButton = document.createElement('button');
            triggerButton.type = 'button';
            triggerButton.className = 'bp-config-trigger';
            triggerButton.setAttribute('aria-haspopup', 'menu');
            triggerButton.setAttribute('aria-expanded', 'false');
            triggerButton.setAttribute('aria-label', '搜索页防护配置');
            triggerButton.innerHTML = `
                <svg class="bp-config-trigger-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="3"></circle>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
                <span class="bp-config-trigger-label">搜索页防护配置</span>
                <svg class="bp-config-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
            `;
            configContainer.appendChild(triggerButton);

            // 创建配置菜单（挂载到 body，避免被顶栏裁剪）
            const menu = document.createElement('div');
            menu.className = 'bp-config-menu';
            menu.setAttribute('role', 'menu');
            menu.setAttribute('aria-label', '搜索页防护配置');
            menu.innerHTML = `
                <div class="bp-config-menu-header">
                    <div class="bp-config-menu-title">
                        <span class="bp-config-menu-title-dot"></span>
                        <span>搜索页防护配置</span>
                    </div>
                    <div class="bp-config-menu-subtitle">调整当前搜索页的防护项，设置即时生效</div>
                </div>
                <div class="bp-config-menu-body">
                    <div class="bp-config-item">
                        <div class="bp-config-item-info">
                            <span class="bp-config-item-label">封面模糊防护</span>
                            <span class="bp-config-item-desc">模糊视频封面，仅在主动选择时显示</span>
                        </div>
                        <button type="button" class="bp-config-switch" role="switch" aria-checked="true" aria-label="封面模糊防护"></button>
                    </div>
                    <div class="bp-config-item">
                        <div class="bp-config-item-info">
                            <span class="bp-config-item-label">隐藏所有课程视频卡片</span>
                            <span class="bp-config-item-desc">在搜索结果中隐藏全部课程视频卡片</span>
                        </div>
                        <button type="button" class="bp-config-switch" role="switch" aria-checked="true" aria-label="隐藏所有课程视频卡片"></button>
                    </div>
                </div>
                <div class="bp-config-menu-footer">封面模糊防护关闭仅本次临时生效，刷新后自动恢复；课程卡片隐藏设置会自动保存。</div>
            `;

            configTriggerEl = triggerButton;
            configMenuEl = menu;

            const switches = menu.querySelectorAll('.bp-config-switch');
            blurConfigSwitchEl = switches[0];
            courseConfigSwitchEl = switches[1];

            // 触发按钮点击事件
            triggerButton.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (menu.classList.contains('open')) {
                    closeConfigMenu();
                } else {
                    openConfigMenu();
                }
            });

            // 封面模糊防护开关
            blurConfigSwitchEl.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (isCoversBLurred) {
                    closeConfigMenu();
                    showConfirmDialog(
                        () => disableBlurProtection(),
                        () => {
                            console.log('[Bilibili纯粹化] 取消关闭视觉防护');
                        }
                    );
                } else {
                    enableBlurProtection();
                }
            });

            // 隐藏所有课程视频卡片开关
            courseConfigSwitchEl.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                setHideCourseVideosEnabled(!hideCourseVideosEnabled);
            });

            document.body.appendChild(menu);
            navBar.appendChild(configContainer);
            syncConfigMenuState();
            console.log('[Bilibili纯粹化] 搜索页防护配置菜单已添加');
        }

        // 监听页面变化
        function setupObserver() {
            const observer = new MutationObserver(() => {
                const videoLists = document.querySelectorAll('.video-list');
                videoLists.forEach(videoList => {
                    hideAdVideos(videoList);
                    hideCourseVideos(videoList);
                    addBlurMask(videoList);
                });
            });

            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
            
            console.log('[Bilibili纯粹化] 搜索页功能已启用');
        }

        // 兜底：搜索页内置数据不可用时，请求视频页解析公开 DOM 元数据
        document.addEventListener('pendingVideoAdded', () => {
            pendingVideos.forEach(video => {
                // 如果未被检查过，进行检查流程
                if (video.dataset.checked) return;
                const keyword = currentSearchKeyword;
                if (!keyword) return;
                if (!video.isConnected) {
                    video.dataset.checked = 'true';
                    searchDebug('fallback-skip-detached', { keyword, title: getCardTitleText(video) });
                    return;
                }
                const generation = searchGeneration;
                const url = buildUrlForTags(video);
                if (!url) {
                    video.dataset.checked = 'true';
                    searchDebug('fallback-skip-no-url', {
                        keyword,
                        title: getCardTitleText(video)
                    });
                    return;
                }
                video.dataset.checked = 'true'; // 设置标记已检查
                const requestInstances = GM_xmlhttpRequest({
                    method: "GET",
                    url: url,
                    headers: {
                        "Connection": "close",
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 Edg/142.0.0.0"
                    },
                    onload: function(response) {
                        if (generation !== searchGeneration || getCurrentSearchKeyword() !== keyword) {
                            searchDebug('fallback-stale', { keyword, url });
                            return;
                        }
                        if (!video.isConnected) {
                            requestInstances.abort();
                            console.log("[Bilibili纯粹化] 检测到废弃节点，已停止对应的请求。");
                            return;
                        }

                        const html = response.responseText || '';
                        const parser = new DOMParser();
                        const doc = parser.parseFromString(html, "text/html");
                        const meta = extractVideoPageMetadata(doc);
                        const decision = evaluateSearchRelevance(keyword, meta);

                        searchDebug('fallback-decision', {
                            keyword,
                            url,
                            title: meta.title,
                            tags: meta.tags,
                            description: meta.description ? meta.description.slice(0, 200) : '',
                            author: meta.author,
                            bio: meta.bio,
                            keep: decision.keep,
                            reason: decision.reason,
                            matched: decision.matched,
                            terms: decision.terms
                        });

                        if (decision.keep) {
                            delete video.dataset.bpHiddenByUs;
                            if (hideCourseVideosEnabled && video.dataset.bpCourseHidden === 'true') {
                                video.style.display = 'none';
                            } else {
                                video.style.display = '';
                            }
                            const title = video.querySelector('.bili-video-card__info--tit')?.textContent || meta.title || '';
                            console.log(`[Bilibili纯粹化] 在视频【${title}】的标签/简介/作者简介中命中关键词，已恢复该视频显示`);
                        }
                    },
                    onerror: function(error) {
                        if (generation !== searchGeneration || getCurrentSearchKeyword() !== keyword) {
                            return;
                        }
                        console.error('请求视频数据失败:', error);
                        searchDebug('fallback-error', { keyword, url, error: String(error) });
                    },
                    onprogress: function(response) {
                        if (!video.isConnected) {
                            requestInstances.abort();
                            console.log("[Bilibili纯粹化] 检测到废弃节点，已停止对应的请求。");
                        }
                    },
                    onreadystatechange: function(respons) {
                        if (!video.isConnected) {
                            requestInstances.abort();
                            console.log("[Bilibili纯粹化] 检测到废弃节点，已停止对应的请求。");
                        }
                    }
                });
                allRequestInstances.add(requestInstances);
            });
        });

        // 多标签页同步课程卡片隐藏配置
        window.addEventListener('storage', (e) => {
            if (e.key !== HIDE_COURSE_STORAGE_KEY) return;
            const nextEnabled = e.newValue === null ? true : e.newValue !== 'false';
            if (nextEnabled !== hideCourseVideosEnabled) {
                setHideCourseVideosEnabled(nextEnabled);
            }
        });

        // 监听url变动
        window.addEventListener(URL_CHANGE_EVENT, handleUrlChange);
        
        // 初始化
        function init() {
            const videoLists = document.querySelectorAll('.video-list');
            
            if (videoLists.length > 0) {
                videoLists.forEach(videoList => {
                    hideAdVideos(videoList);
                    hideCourseVideos(videoList);
                    addBlurMask(videoList);
                });
                setupObserver();
                createSearchProtectConfigMenu(); // 创建搜索页防护配置菜单
            } else {
                setTimeout(init, 500);
            }
        }
        
        init();
    }

    // 启用搜索页功能
    if (window.location.hostname === 'search.bilibili.com') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', removeSearchPageAdVideo);
        } else {
            removeSearchPageAdVideo();
        }
    }

})();