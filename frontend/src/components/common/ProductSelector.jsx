import { useEffect, useRef, useState } from 'react'

function getProductLabel(product) {
  if (!product) {
    return ''
  }
  return `${product.part_code} - ${product.description}`
}

function buildSearchText(product) {
  return [
    product?.part_code,
    product?.description,
    product?.plant?.code,
    product?.warehouse_code,
    product?.product_class,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

export default function ProductSelector({
  products,
  value,
  onChange,
  disabled = false,
  placeholder = 'Search product',
}) {
  const closeTimerRef = useRef(null)
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)

  const selectedProduct = products.find((product) => String(product.id) === String(value))
  const normalizedQuery = query.trim().toLowerCase()
  const filteredProducts = products.filter((product) => {
    if (!normalizedQuery) {
      return true
    }
    return buildSearchText(product).includes(normalizedQuery)
  })

  useEffect(() => {
    setQuery(getProductLabel(selectedProduct))
  }, [selectedProduct])

  useEffect(() => () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current)
    }
  }, [])

  const handleBlur = () => {
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false)
      if (selectedProduct) {
        setQuery(getProductLabel(selectedProduct))
      }
    }, 120)
  }

  const handleFocus = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current)
    }
    setIsOpen(true)
  }

  const handleSelect = (product) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current)
    }
    setQuery(getProductLabel(product))
    setIsOpen(false)
    onChange(String(product.id))
  }

  return (
    <div className={`product-selector ${disabled ? 'disabled' : ''}`}>
      <div className="product-selector-control">
        <input
          className="table-input product-selector-input"
          type="text"
          value={query}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(event) => {
            setQuery(event.target.value)
            setIsOpen(true)
          }}
        />
        {value ? (
          <button
            className="product-selector-clear"
            type="button"
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery('')
              setIsOpen(false)
              onChange('')
            }}
          >
            Clear
          </button>
        ) : null}
      </div>

      {isOpen && !disabled ? (
        <div className="product-selector-menu">
          {filteredProducts.slice(0, 12).map((product) => (
            <button
              key={product.id}
              className={`product-selector-option ${String(product.id) === String(value) ? 'active' : ''}`}
              type="button"
              onMouseDown={(event) => {
                event.preventDefault()
                handleSelect(product)
              }}
            >
              <span className="product-selector-title">{getProductLabel(product)}</span>
              <span className="product-selector-meta">
                {[
                  product.plant?.code,
                  product.warehouse_code ? `WH ${product.warehouse_code}` : null,
                  product.product_class,
                ]
                  .filter(Boolean)
                  .join(' | ') || 'No extra product info'}
              </span>
            </button>
          ))}

          {!filteredProducts.length ? (
            <div className="product-selector-empty">No matching products</div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
