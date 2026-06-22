import React, { useState } from 'react';
import {
  Landmark,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  Receipt,
  PiggyBank,
  Shield,
  ChevronRight,
  Clock,
  Search,
} from 'lucide-react';

const BankingMode = () => {
  const [activeCategory, setActiveCategory] = useState('all');

  const categories = [
    { id: 'all', label: 'All', icon: Landmark },
    { id: 'balance', label: 'Balance', icon: Wallet },
    { id: 'transfer', label: 'Transfer', icon: ArrowUpRight },
    { id: 'deposit', label: 'Deposit', icon: ArrowDownLeft },
    { id: 'cards', label: 'Cards', icon: CreditCard },
    { id: 'bills', label: 'Bills', icon: Receipt },
    { id: 'savings', label: 'Savings', icon: PiggyBank },
    { id: 'security', label: 'Security', icon: Shield },
  ];

  const phrases = [
    { id: 1, text: 'Check my account balance', category: 'balance', icon: Wallet, color: 'from-sky-500 to-blue-600' },
    { id: 2, text: 'Transfer money to savings', category: 'transfer', icon: ArrowUpRight, color: 'from-violet-500 to-purple-600' },
    { id: 3, text: 'Deposit a check', category: 'deposit', icon: ArrowDownLeft, color: 'from-emerald-500 to-teal-600' },
    { id: 4, text: 'Block my credit card', category: 'cards', icon: CreditCard, color: 'from-rose-500 to-pink-600' },
    { id: 5, text: 'Pay electricity bill', category: 'bills', icon: Receipt, color: 'from-amber-500 to-orange-600' },
    { id: 6, text: 'Open a new savings account', category: 'savings', icon: PiggyBank, color: 'from-cyan-500 to-sky-600' },
    { id: 7, text: 'Report fraudulent activity', category: 'security', icon: Shield, color: 'from-red-500 to-rose-600' },
    { id: 8, text: 'Change my PIN', category: 'security', icon: Shield, color: 'from-red-500 to-rose-600' },
  ];

  const recentTransactions = [
    { id: 1, title: 'Grocery Store', amount: '-$45.20', type: 'debit', time: 'Today, 2:30 PM', icon: Receipt },
    { id: 2, title: 'Salary Deposit', amount: '+$2,500.00', type: 'credit', time: 'Yesterday', icon: ArrowDownLeft },
    { id: 3, title: 'Electric Bill', amount: '-$120.50', type: 'debit', time: 'Jun 18', icon: Receipt },
  ];

  const filteredPhrases = activeCategory === 'all'
    ? phrases
    : phrases.filter((p) => p.category === activeCategory);

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Banking Mode</h1>
          <p className="text-sm text-[var(--text-secondary)]">Financial communication made easy</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-soft">
          <Landmark className="h-6 w-6" />
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6 glass-card p-4 flex items-center gap-3">
        <Search className="h-5 w-5 text-[var(--text-tertiary)]" />
        <input
          type="text"
          placeholder="Search banking phrases..."
          className="flex-1 bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
        />
      </div>

      {/* Category Pills */}
      <div className="mb-6 horizontal-scroll">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${
              activeCategory === cat.id
                ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-soft'
                : 'glass-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <cat.icon className="h-4 w-4" />
            {cat.label}
          </button>
        ))}
      </div>

      {/* Quick Phrases Grid */}
      <div className="mb-8">
        <div className="section-header">
          <h2 className="section-title">Quick Phrases</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredPhrases.map((phrase) => (
            <button
              key={phrase.id}
              className="category-card group text-left"
            >
              <div className={`category-icon bg-gradient-to-br ${phrase.color} shadow-soft group-hover:scale-110 transition-transform duration-300`}>
                <phrase.icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[var(--text-primary)] truncate">{phrase.text}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[var(--text-tertiary)] group-hover:translate-x-1 transition-transform" />
            </button>
          ))}
        </div>
      </div>

      {/* Recent Transactions */}
      <div>
        <div className="section-header">
          <h2 className="section-title">Recent Transactions</h2>
          <button className="section-action">View all</button>
        </div>
        <div className="flex flex-col gap-3">
          {recentTransactions.map((tx) => (
            <div key={tx.id} className="transaction-item">
              <div className={`transaction-icon rounded-2xl ${
                tx.type === 'credit'
                  ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
                  : 'bg-gradient-to-br from-rose-500 to-pink-600 text-white'
              }`}>
                <tx.icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-[var(--text-primary)]">{tx.title}</p>
                <div className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                  <Clock className="h-3 w-3" />
                  <span>{tx.time}</span>
                </div>
              </div>
              <p className={`font-semibold ${tx.type === 'credit' ? 'text-green-500' : 'text-red-500'}`}>
                {tx.amount}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BankingMode;
