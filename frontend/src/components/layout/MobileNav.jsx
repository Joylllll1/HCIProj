import React from 'react';
import { scrollBehavior } from '../../hooks/usePhoneLayout';
import Icon from '../common/Icon';

const MOBILE_ITEMS = [
  { id: 'home', label: '首页', icon: 'home' },
  { id: 'drafts', label: '草稿箱', icon: 'inventory_2' },
  null, // compose placeholder
  { id: 'my', label: '我的', icon: 'person', matchPages: ['my', 'bookmarks', 'likes', 'myposts'] },
  { id: 'settings', label: '设置', icon: 'settings' },
];

function MobileNav({ activePage, onNavigate }) {
  const navItems = MOBILE_ITEMS.filter(Boolean);

  const isActive = (item) => {
    if (item.matchPages) return item.matchPages.includes(activePage);
    return activePage === item.id;
  };

  return (
    <nav className="mobile-nav" aria-label="移动导航">
      {navItems.slice(0, 2).map((item) => (
        <button
          className={`mobile-nav-item ${isActive(item) ? 'active' : ''}`}
          key={item.id}
          aria-current={isActive(item) ? 'page' : undefined}
          onClick={() => {
            if (item.id === 'home' && activePage === 'home') {
              window.scrollTo({ top: 0, behavior: scrollBehavior() });
            } else {
              onNavigate(item.id);
            }
          }}
          type="button"
        >
          <Icon name={item.icon} filled={isActive(item)} />
          <span>{item.label}</span>
        </button>
      ))}
      <button
        className="mobile-compose-btn"
        onClick={() => onNavigate('compose')}
        type="button"
        aria-label="发布新动态"
        aria-current={activePage === 'compose' ? 'page' : undefined}
      >
        <Icon name="add" />
      </button>
      {navItems.slice(2).map((item) => (
        <button
          className={`mobile-nav-item ${isActive(item) ? 'active' : ''}`}
          key={item.id}
          aria-current={isActive(item) ? 'page' : undefined}
          onClick={() => onNavigate(item.id)}
          type="button"
        >
          <Icon name={item.icon} filled={isActive(item)} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

export default MobileNav;
