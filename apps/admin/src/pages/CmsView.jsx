import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Globe, FileText, Check, Save } from 'lucide-react';

export default function CmsView() {
  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchPages = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/cms/pages');
      if (res.success) {
        setPages(res.data);
        if (res.data.length > 0) setSelectedPage(res.data[0]);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold font-display text-maroon">Content Management System (CMS) & SEO</h1>
          <p className="text-xs text-gray-500">Edit public portal static pages, Jain Food Promise declarations and SEO metadata</p>
        </div>
      </div>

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
        {selectedPage && (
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
                value={selectedPage.title}
                onChange={(e) => setSelectedPage({ ...selectedPage, title: e.target.value })}
                className="w-full border rounded-lg p-2 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Body Content</label>
              <textarea
                rows={8}
                value={selectedPage.content}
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
        )}
      </div>
    </div>
  );
}

