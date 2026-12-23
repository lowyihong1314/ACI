import { useEffect, useState } from 'react'

import {
  deleteProductRecipe,
  getProductRecipe,
  getProducts,
  saveProductRecipe,
  setProductRecipeCostTraffic,
} from '../../api/production'
import ProductSelector from '../../components/common/ProductSelector'

const DEFAULT_COMPONENT_GROUP_OPTIONS = ['N', 'P', 'K', 'Mgo', 'Boron', 'Cec', 'Om']

function emptyRow() {
  return {
    localId: `${Date.now()}-${Math.random()}`,
    component_group: '',
    material_name: '',
    assay_percent: '',
    qty_kg_per_mt: '',
    unit_price_rm_delivered: '',
    unit_price_cfr: '',
  }
}

function toInputValue(value, fallback = '') {
  if (value === null || value === undefined) {
    return fallback
  }
  return String(value)
}

function toEditableRecipe(recipe) {
  return {
    ...recipe,
    recipe_name: recipe.recipe_name || '',
    batch_size_kg: toInputValue(recipe.batch_size_kg, '2000'),
    exchange_rate: toInputValue(recipe.exchange_rate, '4.1'),
    notes: recipe.notes || '',
    cost_traffic: {
      status: recipe.cost_traffic?.status || 'unset',
      can_manage: Boolean(recipe.cost_traffic?.can_manage),
      has_threshold: Boolean(recipe.cost_traffic?.has_threshold),
      threshold_rm: toInputValue(recipe.cost_traffic?.threshold_rm),
    },
    items: (recipe.items || []).map((item) => ({
      localId: item.id || `${Date.now()}-${Math.random()}`,
      id: item.id || null,
      component_group: item.component_group || '',
      material_name: item.material_name || '',
      assay_percent: toInputValue(item.assay_percent),
      qty_kg_per_mt: toInputValue(item.qty_kg_per_mt),
      unit_price_rm_delivered: toInputValue(item.unit_price_rm_delivered),
      unit_price_cfr: toInputValue(item.unit_price_cfr),
      qty_ratio_ton: item.qty_ratio_ton || 0,
      effective_unit_price_rm: item.effective_unit_price_rm || 0,
      batch_qty_kg: item.batch_qty_kg || 0,
      cost_per_mt_rm: item.cost_per_mt_rm || 0,
      nutrient_contribution: item.nutrient_contribution || 0,
    })),
  }
}

function formatNumber(value, digits = 3) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '-'
  }
  return Number(value).toFixed(digits)
}

function parseNumber(value) {
  if (value === '' || value === null || value === undefined) {
    return null
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function buildPreviewRecipe(recipe) {
  const exchangeRate = parseNumber(recipe.exchange_rate) || 0
  const batchSizeKg = parseNumber(recipe.batch_size_kg) || 0
  const contributionMap = new Map()

  const items = recipe.items.map((item) => {
    const qtyKgPerMt = parseNumber(item.qty_kg_per_mt) || 0
    const qtyRatioTon = qtyKgPerMt / 1000
    const manualRm = parseNumber(item.unit_price_rm_delivered)
    const cfr = parseNumber(item.unit_price_cfr)
    const effectiveUnitPriceRm = manualRm ?? ((cfr || 0) * exchangeRate)
    const batchQtyKg = qtyRatioTon * batchSizeKg
    const costPerMtRm = qtyRatioTon * effectiveUnitPriceRm
    const assayPercent = parseNumber(item.assay_percent)
    const nutrientContribution = assayPercent === null ? 0 : (qtyKgPerMt * assayPercent) / 1000

    if (item.component_group) {
      contributionMap.set(
        item.component_group,
        (contributionMap.get(item.component_group) || 0) + nutrientContribution,
      )
    }

    return {
      ...item,
      qty_ratio_ton: qtyRatioTon,
      effective_unit_price_rm: effectiveUnitPriceRm,
      batch_qty_kg: batchQtyKg,
      cost_per_mt_rm: costPerMtRm,
      nutrient_contribution: nutrientContribution,
    }
  })

  const totals = {
    item_count: items.length,
    total_qty_kg_per_mt: items.reduce((sum, item) => sum + (parseNumber(item.qty_kg_per_mt) || 0), 0),
    total_ratio_ton: items.reduce((sum, item) => sum + item.qty_ratio_ton, 0),
    total_cost_per_mt_rm: items.reduce((sum, item) => sum + item.cost_per_mt_rm, 0),
    total_batch_qty_kg: items.reduce((sum, item) => sum + item.batch_qty_kg, 0),
  }
  const thresholdRm = parseNumber(recipe.cost_traffic?.threshold_rm)

  return {
    ...recipe,
    items,
    totals,
    contribution_summary: Array.from(contributionMap.entries()).map(([componentGroup, value]) => ({
      component_group: componentGroup,
      value,
    })),
    cost_traffic: {
      status:
        thresholdRm !== null
          ? totals.total_cost_per_mt_rm > thresholdRm
            ? 'red'
            : 'green'
          : recipe.cost_traffic?.status || 'unset',
      can_manage: Boolean(recipe.cost_traffic?.can_manage),
      has_threshold: thresholdRm !== null || Boolean(recipe.cost_traffic?.has_threshold),
      threshold_rm: thresholdRm === null ? '' : String(thresholdRm),
    },
  }
}

function getCostTrafficClassName(costTraffic, isActionable) {
  const classes = ['summary-card', 'traffic-card']
  if (costTraffic?.status === 'red') {
    classes.push('traffic-red')
  } else if (costTraffic?.status === 'green') {
    classes.push('traffic-green')
  } else {
    classes.push('traffic-unset')
  }
  if (isActionable) {
    classes.push('traffic-card-actionable')
  }
  return classes.join(' ')
}

function getCostTrafficDetail(costTraffic, batchQtyKg, isUpdating) {
  if (isUpdating) {
    return 'Updating traffic number...'
  }
  if (costTraffic?.can_manage) {
    if (costTraffic?.threshold_rm !== '' && costTraffic?.threshold_rm !== null && costTraffic?.threshold_rm !== undefined) {
      return `Traffic RM ${formatNumber(costTraffic.threshold_rm)} / Batch ${formatNumber(batchQtyKg)} KG`
    }
    return `Click to set traffic number / Batch ${formatNumber(batchQtyKg)} KG`
  }
  if (costTraffic?.has_threshold) {
    return `Traffic ${costTraffic.status === 'red' ? 'over' : 'within'} / Batch ${formatNumber(batchQtyKg)} KG`
  }
  return `Batch ${formatNumber(batchQtyKg)} KG`
}

function getCostTrafficStatusLabel(costTraffic) {
  if (costTraffic?.status === 'red') {
    return 'Traffic: Over target'
  }
  if (costTraffic?.status === 'green') {
    return 'Traffic: Within target'
  }
  return 'Traffic: Not set'
}

export default function ProductRecipePage({
  selectedProductId,
  onSelectedProductChange,
}) {
  const [products, setProducts] = useState([])
  const [currentProductId, setCurrentProductId] = useState(selectedProductId || '')
  const [groupOptions, setGroupOptions] = useState(DEFAULT_COMPONENT_GROUP_OPTIONS)
  const [recipe, setRecipe] = useState(null)
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [loadingRecipe, setLoadingRecipe] = useState(false)
  const [saving, setSaving] = useState(false)
  const [updatingTraffic, setUpdatingTraffic] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const previewRecipe = recipe ? buildPreviewRecipe(recipe) : null

  useEffect(() => {
    if (selectedProductId) {
      setCurrentProductId(String(selectedProductId))
    }
  }, [selectedProductId])

  useEffect(() => {
    const loadProducts = async () => {
      setLoadingProducts(true)
      setError('')
      try {
        const response = await getProducts()
        const items = response.items || []
        setProducts(items)

        if (items.length && !selectedProductId) {
          setCurrentProductId((current) => current || String(items[0].id))
        }
      } catch (requestError) {
        setError(requestError.message || 'Unable to load products.')
      } finally {
        setLoadingProducts(false)
      }
    }

    loadProducts()
  }, [selectedProductId])

  useEffect(() => {
    const loadRecipe = async () => {
      if (!currentProductId) {
        setRecipe(null)
        return
      }

      setLoadingRecipe(true)
      setError('')
      try {
        const response = await getProductRecipe(currentProductId)
        setRecipe(toEditableRecipe(response.item))
        setGroupOptions(response.item.component_group_options || DEFAULT_COMPONENT_GROUP_OPTIONS)
      } catch (requestError) {
        setError(requestError.message || 'Unable to load product recipe.')
      } finally {
        setLoadingRecipe(false)
      }
    }

    loadRecipe()
  }, [currentProductId])

  const handleProductChange = (nextProductId) => {
    setCurrentProductId(nextProductId)
    setMessage('')
    setError('')
    if (onSelectedProductChange) {
      onSelectedProductChange(nextProductId)
    }
  }

  const updateRecipeField = (field, value) => {
    setMessage('')
    setError('')
    setRecipe((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const updateRowField = (localId, field, value) => {
    setMessage('')
    setError('')
    setRecipe((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.localId === localId ? { ...item, [field]: value } : item,
      ),
    }))
  }

  const addRow = () => {
    setRecipe((current) => ({
      ...current,
      items: [...current.items, emptyRow()],
    }))
  }

  const removeRow = (localId) => {
    setRecipe((current) => ({
      ...current,
      items: current.items.filter((item) => item.localId !== localId),
    }))
  }

  const handleSave = async () => {
    if (!currentProductId || !recipe) {
      return
    }

    setSaving(true)
    setMessage('')
    setError('')

    try {
      const response = await saveProductRecipe(currentProductId, {
        recipe_name: recipe.recipe_name,
        batch_size_kg: recipe.batch_size_kg,
        exchange_rate: recipe.exchange_rate,
        notes: recipe.notes,
        items: recipe.items.map((item) => ({
          component_group: item.component_group,
          material_name: item.material_name,
          assay_percent: item.assay_percent,
          qty_kg_per_mt: item.qty_kg_per_mt,
          unit_price_rm_delivered: item.unit_price_rm_delivered,
          unit_price_cfr: item.unit_price_cfr,
        })),
      })

      setRecipe(toEditableRecipe(response.item))
      setGroupOptions(response.item.component_group_options || DEFAULT_COMPONENT_GROUP_OPTIONS)
      setMessage(response.message || 'Recipe saved')
    } catch (requestError) {
      setError(requestError.message || 'Unable to save recipe.')
    } finally {
      setSaving(false)
    }
  }

  const handleClear = async () => {
    if (!currentProductId) {
      return
    }

    const confirmed = window.confirm('Clear the entire recipe for this product?')
    if (!confirmed) {
      return
    }

    setSaving(true)
    setMessage('')
    setError('')

    try {
      const response = await deleteProductRecipe(currentProductId)
      const freshRecipe = await getProductRecipe(currentProductId)
      setRecipe(toEditableRecipe(freshRecipe.item))
      setGroupOptions(freshRecipe.item.component_group_options || DEFAULT_COMPONENT_GROUP_OPTIONS)
      setMessage(response.message || 'Recipe cleared')
    } catch (requestError) {
      setError(requestError.message || 'Unable to clear recipe.')
    } finally {
      setSaving(false)
    }
  }

  const handleSetCostTraffic = async () => {
    if (!currentProductId || !recipe || !previewRecipe?.cost_traffic?.can_manage || updatingTraffic) {
      return
    }

    const nextValue = window.prompt(
      'Set COST / MT traffic number. Leave blank to clear it.',
      recipe.cost_traffic?.threshold_rm || '',
    )
    if (nextValue === null) {
      return
    }

    const normalizedValue = nextValue.trim()
    if (normalizedValue && Number.isNaN(Number(normalizedValue))) {
      setMessage('')
      setError('Traffic number must be a valid number.')
      return
    }

    if (normalizedValue && Number(normalizedValue) < 0) {
      setMessage('')
      setError('Traffic number must be 0 or above.')
      return
    }

    setUpdatingTraffic(true)
    setMessage('')
    setError('')

    try {
      const response = await setProductRecipeCostTraffic(currentProductId, {
        threshold_rm: normalizedValue === '' ? null : normalizedValue,
      })
      setRecipe(toEditableRecipe(response.item))
      setGroupOptions(response.item.component_group_options || DEFAULT_COMPONENT_GROUP_OPTIONS)
      setMessage(normalizedValue === '' ? 'Recipe cost traffic cleared' : (response.message || 'Recipe cost traffic updated'))
    } catch (requestError) {
      setError(requestError.message || 'Unable to update recipe cost traffic.')
    } finally {
      setUpdatingTraffic(false)
    }
  }

  return (
    <section className="module-card recipe-page">
      <div className="module-header">
        <div>
          <p className="content-label">Recipes</p>
          <h2>Product Recipes</h2>
          <p className="card-description">
            Each product can maintain one recipe header and multiple material rows, following the same structure as your Excel recipe sheet.
          </p>
        </div>
        <label className="field recipe-product-field">
          <span>Product</span>
          <ProductSelector
            products={products}
            value={currentProductId}
            disabled={loadingProducts}
            placeholder="Search by part code, description, plant, warehouse..."
            onChange={handleProductChange}
          />
        </label>
      </div>

      {message ? <p className="success-message">{message}</p> : null}
      {error ? <p className="error-message">{error}</p> : null}
      {loadingProducts || loadingRecipe ? <p className="loading-text">Loading recipe...</p> : null}

      {!loadingProducts && !loadingRecipe && previewRecipe ? (
        <>
          <div className="summary-card-grid">
            <div className="summary-card">
              <p className="content-label">Product</p>
              <strong>{previewRecipe.product?.part_code || '-'}</strong>
              <span>{previewRecipe.product?.description || '-'}</span>
            </div>
            <div className="summary-card">
              <p className="content-label">Rows</p>
              <strong>{previewRecipe.totals?.item_count || 0}</strong>
              <span>Recipe material lines</span>
            </div>
            <div className="summary-card">
              <p className="content-label">Qty / MT</p>
              <strong>{formatNumber(previewRecipe.totals?.total_qty_kg_per_mt)} KG</strong>
              <span>{formatNumber(previewRecipe.totals?.total_ratio_ton, 3)} ton ratio</span>
            </div>
            {previewRecipe.cost_traffic?.can_manage ? (
              <button
                type="button"
                className={getCostTrafficClassName(previewRecipe.cost_traffic, true)}
                onClick={handleSetCostTraffic}
                disabled={updatingTraffic || saving}
              >
                <p className="content-label">Cost / MT</p>
                <strong>RM {formatNumber(previewRecipe.totals?.total_cost_per_mt_rm)}</strong>
                <span>{getCostTrafficDetail(previewRecipe.cost_traffic, previewRecipe.totals?.total_batch_qty_kg, updatingTraffic)}</span>
                <span className="traffic-status-label">{getCostTrafficStatusLabel(previewRecipe.cost_traffic)}</span>
              </button>
            ) : (
              <div className={getCostTrafficClassName(previewRecipe.cost_traffic, false)}>
                <p className="content-label">Cost / MT</p>
                <strong>RM {formatNumber(previewRecipe.totals?.total_cost_per_mt_rm)}</strong>
                <span>{getCostTrafficDetail(previewRecipe.cost_traffic, previewRecipe.totals?.total_batch_qty_kg, updatingTraffic)}</span>
                <span className="traffic-status-label">{getCostTrafficStatusLabel(previewRecipe.cost_traffic)}</span>
              </div>
            )}
          </div>

          {previewRecipe.contribution_summary?.length ? (
            <div className="summary-card-grid">
              {previewRecipe.contribution_summary.map((item) => (
                <div className="summary-card" key={item.component_group}>
                  <p className="content-label">{item.component_group}</p>
                  <strong>{formatNumber(item.value)}</strong>
                  <span>Calculated contribution</span>
                </div>
              ))}
            </div>
          ) : null}

          <section className="module-card">
            <div className="recipe-header-grid">
              <label className="field">
                <span>Recipe Name</span>
                <input
                  value={recipe.recipe_name}
                  onChange={(event) => updateRecipeField('recipe_name', event.target.value)}
                  placeholder="Recipe title"
                />
              </label>

              <label className="field">
                <span>Batch Size (KG)</span>
                <input
                  type="number"
                  step="0.001"
                  value={recipe.batch_size_kg}
                  onChange={(event) => updateRecipeField('batch_size_kg', event.target.value)}
                  placeholder="2000"
                />
              </label>

              <label className="field">
                <span>E.rate</span>
                <input
                  type="number"
                  step="0.0001"
                  value={recipe.exchange_rate}
                  onChange={(event) => updateRecipeField('exchange_rate', event.target.value)}
                  placeholder="4.1"
                />
              </label>
            </div>

            <label className="field">
              <span>Notes</span>
              <textarea
                className="table-input recipe-notes"
                value={recipe.notes}
                onChange={(event) => updateRecipeField('notes', event.target.value)}
                placeholder="Optional notes about this recipe"
              />
            </label>

            <div className="module-actions">
              <button className="submit-button" type="button" disabled={saving} onClick={handleSave}>
                {saving ? 'Saving...' : 'Save Recipe'}
              </button>
              <button className="mini-button" type="button" onClick={addRow}>
                Add Row
              </button>
              <button className="mini-button ghost-button" type="button" disabled={saving} onClick={handleClear}>
                Clear Recipe
              </button>
            </div>
          </section>

          <div className="table-scroll">
            <table className="data-table recipe-table">
              <thead>
                <tr>
                  <th>Group</th>
                  <th>Material</th>
                  <th>%</th>
                  <th>Qty KG/MT</th>
                  <th>Ratio T</th>
                  <th>RM Del</th>
                  <th>CFR</th>
                  <th>Eff. RM</th>
                  <th>Batch KG</th>
                  <th>Cost MT</th>
                  <th>Contribution</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {previewRecipe.items.map((item) => (
                  <tr key={item.localId}>
                    <td>
                      <input
                        className="table-input"
                        list="recipe-component-groups"
                        value={item.component_group}
                        onChange={(event) => updateRowField(item.localId, 'component_group', event.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="table-input"
                        value={item.material_name}
                        onChange={(event) => updateRowField(item.localId, 'material_name', event.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="table-input"
                        type="number"
                        step="0.001"
                        value={item.assay_percent}
                        onChange={(event) => updateRowField(item.localId, 'assay_percent', event.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="table-input"
                        type="number"
                        step="0.001"
                        value={item.qty_kg_per_mt}
                        onChange={(event) => updateRowField(item.localId, 'qty_kg_per_mt', event.target.value)}
                      />
                    </td>
                    <td>{formatNumber(item.qty_ratio_ton)}</td>
                    <td>
                      <input
                        className="table-input"
                        type="number"
                        step="0.001"
                        value={item.unit_price_rm_delivered}
                        onChange={(event) => updateRowField(item.localId, 'unit_price_rm_delivered', event.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="table-input"
                        type="number"
                        step="0.001"
                        value={item.unit_price_cfr}
                        onChange={(event) => updateRowField(item.localId, 'unit_price_cfr', event.target.value)}
                      />
                    </td>
                    <td>{formatNumber(item.effective_unit_price_rm)}</td>
                    <td>{formatNumber(item.batch_qty_kg)}</td>
                    <td>{formatNumber(item.cost_per_mt_rm)}</td>
                    <td>{formatNumber(item.nutrient_contribution)}</td>
                    <td className="action-cell">
                      <button className="mini-button ghost-button" type="button" onClick={() => removeRow(item.localId)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
                {!recipe.items.length ? (
                  <tr>
                    <td colSpan="12" className="empty-cell">
                      No recipe rows yet. Add the first material row to start building the product recipe.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <datalist id="recipe-component-groups">
            {groupOptions.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </>
      ) : null}
    </section>
  )
}
