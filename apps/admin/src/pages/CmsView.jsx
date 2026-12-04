import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  Globe,
  FileText,
  Check,
  Save,
  Search,
  Layers,
  ShieldCheck,
  HeadphonesIcon
} from 'lucide-react';

export default function CmsView() {
  const location = useLocation();
  const navigate = useNavigate();

  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sync tab with URL query parameter
  const getTabFromUrl = () => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const validTabs = ['about', 'how-it-works', 'promise', 'faq', 'policies', 'seo'];
    if (tab && validTabs.includes(tab)) return tab;
    return 'all';
  };

  const [activeTab, setActiveTab] = useState(getTabFromUrl());

  useEffect(() => {
    const tab = getTabFromUrl();
    setActiveTab(tab);
    if (pages.length > 0) {
      if (tab === 'about') {
        const p = pages.find((page) => page.slug === 'about-us' || page.slug === 'about');
        if (p) setSelectedPage(p);
      } else if (tab === 'how-it-works') {
        const p = pages.find((page) => page.slug === 'how-it-works');
        if (p) setSelectedPage(p);
      } else if (tab === 'promise') {
        const p = pages.find((page) => page.slug === 'jain-food-promise');
        if (p) setSelectedPage(p);
      } else if (tab === 'faq') {
        const p = pages.find((page) => page.slug === 'faq');
        if (p) setSelectedPage(p);
      } else if (tab === 'policies') {
        const p = pages.find((page) => page.slug === 'terms-and-conditions' || page.slug === 'terms');
        if (p) setSelectedPage(p);
      }
    }
  }, [location.search, pages]);

  const setTab = (tabKey) => {
    setActiveTab(tabKey);
    if (tabKey === 'all') {
      navigate('/admin/cms');
    } else {
      navigate(`/admin/cms?tab=${tabKey}`);
    }
  };

  const fetchPages = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/cms/pages');
      if (res.success && res.data) {
        setPages(res.data);
        const tab = getTabFromUrl();
        if (tab === 'about') {
          const p = res.data.find((page) => page.slug === 'about-us' || page.slug === 'about');
          setSelectedPage(p || res.data[0]);
        } else if (tab === 'how-it-works') {
          const p = res.data.find((page) => page.slug === 'how-it-works');
          setSelectedPage(p || res.data[0]);
        } else if (tab === 'promise') {
          const p = res.data.find((page) => page.slug === 'jain-food-promise');
          setSelectedPage(p || res.data[0]);
        } else if (tab === 'faq') {
          const p = res.data.find((page) => page.slug === 'faq');
          setSelectedPage(p || res.data[0]);
        } else if (tab === 'policies') {
          const p = res.data.find((page) => page.slug === 'terms-and-conditions' || page.slug === 'terms');
          setSelectedPage(p || res.data[0]);
        } else {
          setSelectedPage(res.data[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPages();
  }, []);

  const handleSavePage = async () => {
    if (!selectedPage) return;
    try {
      const res = await api.put(`/admin/cms/pages/${selectedPage.slug}`, {
        title: selectedPage.title,
        content: selectedPage.content,
        seoTitle: selectedPage.seoTitle,
        metaDescription: selectedPage.metaDescription
      });
      if (res.success) {
        alert('Public page and SEO content published successfully!');
        fetchPages();
      }
    } catch (err) {
      alert(err.message || 'Save failed');
    }
  };

  const tabs = [
    { id: 'all', label: '71. Website Pages', icon: Globe },
    { id: 'about', label: '72. About & Vision', icon: FileText },
    { id: 'how-it-works', label: '73. How It Works', icon: Layers },
    { id: 'promise', label: '74. Quality & Hygiene Promise', icon: ShieldCheck },
    { id: 'faq', label: '75. FAQ Management', icon: HeadphonesIcon },
    { id: 'policies', label: '76. Policies & Terms', icon: FileText },
    { id: 'seo', label: '77. SEO Management', icon: Search }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Content Management System (CMS) & SEO</h1>
          <p className="text-xs text-gray-500">Edit public portal static pages, Quality Promise declarations and SEO metadata</p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-semibold scrollbar-none border-b border-gray-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-maroon text-white font-bold shadow-xs'
                  : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 77: SEO MANAGEMENT OVERVIEW */}
      {activeTab === 'seo' ? (
        <div className="space-y-4">
          <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4 text-xs">
            <h3 className="font-bold text-sm text-gray-900 border-b pb-2">77. Search Engine Optimization (SEO) & Meta Tags</h3>
            <p className="text-gray-600">
              Configure search engine indexability, Google rich snippets, OpenGraph cards and canonical URL structures across the platform.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pages.map((p) => (
                <div key={p.slug} className="p-4 border rounded-xl space-y-2 bg-gray-50/50">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-900">{p.title}</span>
                    <span className="font-mono text-[10px] text-gray-400">/{p.slug}</span>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 block uppercase">SEO Title</label>
                    <p className="font-medium text-gray-800">{p.seoTitle || `${p.title} | Noodle`}</p>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-gray-500 block uppercase">Meta Description</label>
                    <p className="text-gray-600 text-[11px] line-clamp-2">{p.metaDescription || 'Delicious meals delivered hot and fast from neighborhood restaurants to your doorstep.'}</p>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedPage(p);
                      setTab('all');
                    }}
                    className="text-maroon font-bold text-[11px] hover:underline pt-1 block"
                  >
                    Edit SEO Meta →
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* STANDARD PAGE EDITOR */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Page selector */}
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm space-y-2 text-xs">
            <p className="font-bold text-gray-500 uppercase tracking-wider text-[10px] mb-2">Public Web Pages</p>
            {pages.map((p) => (
              <button
                key={p.slug}
                onClick={() => setSelectedPage(p)}
                className={`w-full text-left p-2.5 rounded-lg font-semibold transition ${
                  selectedPage?.slug === p.slug ? 'bg-maroon text-white shadow-sm' : 'hover:bg-gray-100 text-gray-700'
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>

          {/* Page Editor */}
          {selectedPage ? (
            <div className="md:col-span-3 bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4 text-xs">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="font-bold text-base text-gray-900">Editing: {selectedPage.title}</h3>
                <button
                  onClick={handleSavePage}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-lg font-bold shadow transition"
                >
                  <Save size={14} />
                  <span>Publish Updates</span>
                </button>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Page Headline</label>
                <input
                  type="text"
                  value={selectedPage.title || ''}
                  onChange={(e) => setSelectedPage({ ...selectedPage, title: e.target.value })}
                  className="w-full border rounded-lg p-2 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Body Content</label>
                <textarea
                  rows={8}
                  value={selectedPage.content || ''}
                  onChange={(e) => setSelectedPage({ ...selectedPage, content: e.target.value })}
                  className="w-full border rounded-lg p-2.5 font-mono text-xs leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">SEO Title Tag (&lt;title&gt;)</label>
                  <input
                    type="text"
                    value={selectedPage.seoTitle || ''}
                    onChange={(e) => setSelectedPage({ ...selectedPage, seoTitle: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Meta Description</label>
                  <input
                    type="text"
                    value={selectedPage.metaDescription || ''}
                    onChange={(e) => setSelectedPage({ ...selectedPage, metaDescription: e.target.value })}
                    className="w-full border rounded-lg p-2 text-xs"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="md:col-span-3 bg-white p-12 text-center text-xs text-gray-400 rounded-xl border border-dashed">
              Select a page to edit content and SEO settings.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
