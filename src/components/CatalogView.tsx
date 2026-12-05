import { Plus, Trash2 } from 'lucide-react';
import type { ObjectionHandler, ProductTier } from '../types/sales';

interface CatalogViewProps {
  catalog: ProductTier[];
  objections: ObjectionHandler[];
  onChangeCatalog: (next: ProductTier[]) => void;
  onChangeObjections: (next: ObjectionHandler[]) => void;
}

export function CatalogView({
  catalog,
  objections,
  onChangeCatalog,
  onChangeObjections,
}: CatalogViewProps) {
  function updateTier(id: string, patch: Partial<ProductTier>) {
    onChangeCatalog(catalog.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function addTier() {
    const nextTier: ProductTier = {
      id: `tier-${Date.now()}`,
      name: 'Custom Plan',
      audience: 'For mid-market teams',
      monthlyPrice: 299,
      annualPrice: 249,
      seatLimit: 'Up to 25 seats · 15,000 tracked leads/mo',
      highlights: 'CRM sync, automated BANT scoring, custom playbooks.',
    };
    onChangeCatalog([...catalog, nextTier]);
  }

  function removeTier(id: string) {
    if (catalog.length <= 1) return;
    onChangeCatalog(catalog.filter((t) => t.id !== id));
  }

  function updateObjection(id: string, patch: Partial<ObjectionHandler>) {
    onChangeObjections(
      objections.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    );
  }

  function addObjection() {
    onChangeObjections([
      ...objections,
      {
        id: `obj-${Date.now()}`,
        objection: 'New buyer objection or procurement question',
        response: 'Approved advisor response grounded in product capabilities.',
      },
    ]);
  }

  function removeObjection(id: string) {
    onChangeObjections(objections.filter((o) => o.id !== id));
  }

  return (
    <div className="h-full overflow-y-auto bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-5xl space-y-10">
        {/* Product Tiers Section */}
        <section aria-labelledby="catalog-tiers-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="catalog-tiers-heading"
                className="text-lg font-semibold text-slate-900"
              >
                Product Tiers & Pricing Grounding
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Changes made here update the sales advisor’s live pricing quotes and
                plan recommendations immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={addTier}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Plan Tier
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {catalog.map((tier) => (
              <div
                key={tier.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <label className="sr-only" htmlFor={`tier-name-${tier.id}`}>
                        Plan Name
                      </label>
                      <input
                        id={`tier-name-${tier.id}`}
                        type="text"
                        value={tier.name}
                        onChange={(e) =>
                          updateTier(tier.id, { name: e.target.value })
                        }
                        className="w-full rounded-md border border-transparent px-1.5 py-0.5 text-base font-semibold text-slate-900 hover:border-slate-200 focus:border-blue-600 focus:outline-none"
                      />
                      <label className="sr-only" htmlFor={`tier-aud-${tier.id}`}>
                        Target Audience
                      </label>
                      <input
                        id={`tier-aud-${tier.id}`}
                        type="text"
                        value={tier.audience}
                        onChange={(e) =>
                          updateTier(tier.id, { audience: e.target.value })
                        }
                        className="mt-0.5 w-full rounded-md border border-transparent px-1.5 py-0.5 text-xs text-slate-500 hover:border-slate-200 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    {catalog.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTier(tier.id)}
                        aria-label={`Remove ${tier.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-y border-slate-100 py-3">
                    <div>
                      <label
                        htmlFor={`tier-annual-${tier.id}`}
                        className="block text-xs text-slate-500"
                      >
                        Annual ($/mo)
                      </label>
                      <input
                        id={`tier-annual-${tier.id}`}
                        type="number"
                        min={0}
                        value={tier.annualPrice}
                        onChange={(e) =>
                          updateTier(tier.id, {
                            annualPrice: Number(e.target.value) || 0,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`tier-monthly-${tier.id}`}
                        className="block text-xs text-slate-500"
                      >
                        Monthly ($/mo)
                      </label>
                      <input
                        id={`tier-monthly-${tier.id}`}
                        type="number"
                        min={0}
                        value={tier.monthlyPrice}
                        onChange={(e) =>
                          updateTier(tier.id, {
                            monthlyPrice: Number(e.target.value) || 0,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`tier-seats-${tier.id}`}
                      className="block text-xs font-medium text-slate-600"
                    >
                      Seat & Volume Limits
                    </label>
                    <input
                      id={`tier-seats-${tier.id}`}
                      type="text"
                      value={tier.seatLimit}
                      onChange={(e) =>
                        updateTier(tier.id, { seatLimit: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`tier-highlights-${tier.id}`}
                      className="block text-xs font-medium text-slate-600"
                    >
                      Deliverables & Capabilities
                    </label>
                    <textarea
                      id={`tier-highlights-${tier.id}`}
                      rows={3}
                      value={tier.highlights}
                      onChange={(e) =>
                        updateTier(tier.id, { highlights: e.target.value })
                      }
                      className="mt-1 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Objection Handling Playbook */}
        <section
          aria-labelledby="objection-playbook-heading"
          className="rounded-xl border border-slate-200 bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h2
                id="objection-playbook-heading"
                className="text-base font-semibold text-slate-900"
              >
                Objection Handling Playbook
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Approved talk tracks injected into the sales advisor system prompt.
              </p>
            </div>
            <button
              type="button"
              onClick={addObjection}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Talk Track
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {objections.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-1 gap-4 px-6 py-5 md:grid-cols-[1fr_1.4fr_auto]"
              >
                <div>
                  <label
                    htmlFor={`obj-q-${item.id}`}
                    className="block text-xs font-medium text-slate-500"
                  >
                    Buyer Objection
                  </label>
                  <textarea
                    id={`obj-q-${item.id}`}
                    rows={2}
                    value={item.objection}
                    onChange={(e) =>
                      updateObjection(item.id, { objection: e.target.value })
                    }
                    className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`obj-r-${item.id}`}
                    className="block text-xs font-medium text-slate-500"
                  >
                    Approved Sales Response
                  </label>
                  <textarea
                    id={`obj-r-${item.id}`}
                    rows={2}
                    value={item.response}
                    onChange={(e) =>
                      updateObjection(item.id, { response: e.target.value })
                    }
                    className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex items-end justify-end">
                  <button
                    type="button"
                    onClick={() => removeObjection(item.id)}
                    aria-label="Remove objection handler"
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
