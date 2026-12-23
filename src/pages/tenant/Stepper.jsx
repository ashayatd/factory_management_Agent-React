import { useEffect, useRef } from 'react'
import { Icon, Panel } from './ui'
import './stepper.css'

export default function Stepper({ title, steps, current, select, children, actions }) {
  const list = useRef(null)
  useEffect(() => {
    const container = list.current
    const button = container.querySelector('[aria-current="step"]')
    const top = button.offsetTop
    const bottom = top + button.offsetHeight
    if (top < container.scrollTop) container.scrollTop = top
    else if (bottom > container.scrollTop + container.clientHeight) container.scrollTop = bottom - container.clientHeight
  }, [current.id, current.sequence])

  function navigate(event, index) {
    const target = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: steps.length - 1 }[event.key]
    if (target === undefined) return
    event.preventDefault()
    if (steps[target]) {
      list.current.children[target].querySelector('button').focus()
      select(steps[target].id)
    }
  }

  return <nav className="step-nav" aria-label={title}>
    <Panel title={title} actions={actions}>
      <ol className="step-list" ref={list}>
        {steps.map((step, index) => <li key={step.id}>
          <button type="button" aria-current={step.id === current.id ? 'step' : undefined}
            aria-controls="step-details" onClick={() => select(step.id)} onKeyDown={event => navigate(event, index)}>
            <span className="step-number">{step.sequence}</span>
            <span className="step-label">
              <strong>{step.step_name}</strong>
              {children(step, index)}
            </span>
            {step.id === current.id && <Icon d="m9 6 6 6-6 6" />}
          </button>
        </li>)}
      </ol>
    </Panel>
  </nav>
}
