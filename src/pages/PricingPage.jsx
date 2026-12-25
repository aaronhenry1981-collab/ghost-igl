import { useState } from 'react'
import { useCheckoutResume } from '../hooks/useCheckoutResume'
import { Link } from 'react-router-dom'
import PricingSection from '../components/PricingSection'
import TestimonialCards from '../components/TestimonialCards'
import { PLAN_FACTS } from '../config/planFacts'
import { useTestimonials } from '../hooks/useTestimonials'

// /pricing: the same plans as the home page's #pricing section, as a page of
// its own (title "Recon 6 Pricing — …" from config/routeMeta.js), followed by
// the same published testimonials as the home page.
export default function PricingPage() {
  const [checkoutError, setCheckoutError] = useState(null)
  useCheckoutResume(error => setCheckoutError(error.message))
  const { basic, pro } = PLAN_FACTS
  const { visible: testimonials } = useTestimonials()
  return (
    <div className="pricing-page">
      <header className="section-header pricing-page-header">
        <div className="section-label">Plans</div>
        <h1>Recon 6 plans and pricing</h1>
        <p>
          Basic is ${basic.monthlyUsd}/month for one screenshot review and a saved drill. Pro is ${pro.monthlyUsd}/month for advanced strategies,
          {' '}{pro.aiReviewsPerMonth} AI screenshot reviews a month and the desktop coach. Every plan, side by side, is below.
        </p>
        <p className="pricing-page-links">
          <Link to="/vod?demo=1">View the free round review sample</Link>
          {' · '}
          <a href="/coaching/index.html">1-on-1 coaching sessions</a>
          {' · '}
          <Link to="/refund">Refund policy</Link>
        </p>
      </header>
      <PricingSection externalError={checkoutError} />
      {testimonials.length > 0 && (
        <section className="section" id="testimonials" aria-labelledby="pricing-testimonials-title">
          <div className="section-header">
            <div className="section-label">Testimonials</div>
            <h2 id="pricing-testimonials-title">What Players Say</h2>
            <p>Feedback from R6 players who have used Recon 6.</p>
          </div>
          <TestimonialCards testimonials={testimonials} />
        </section>
      )}
    </div>
  )
}
