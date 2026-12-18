import { analytics } from "@/app/v2/_components/analytics"
import { isLiveTrackingEnabled } from "@/lib/analytics/tracking-gate"

jest.mock("@/lib/analytics/tracking-gate", () => ({ isLiveTrackingEnabled: jest.fn() }))
jest.mock("@/components/analytics/meta-pixel", () => ({ trackMetaEvent: jest.fn() }))

test("only fixed homepage, pricing and FAQ tokens reach the Google tag, and only when enabled", () => {
  const tag = jest.fn()
  window.gtag = tag
  const clicks = () => {
    analytics.track({ name: "cta_click", location: "hero", page: "homepage", label: "Start my filing" })
    analytics.track({ name: "cta_click", location: "tier_card", page: "pricing", label: "private label" })
    analytics.track({ name: "tier_select", page: "pricing", tier: "private tier" })
    analytics.track({ name: "faq_expand", page: "homepage", question: "private question", index: 2 })
  }
  jest.mocked(isLiveTrackingEnabled).mockReturnValue(false)
  clicks()
  expect(tag).not.toHaveBeenCalled()
  jest.mocked(isLiveTrackingEnabled).mockReturnValue(true)
  clicks()
  expect(tag.mock.calls).toEqual([
    ["event", "select_content", { page_slug: "homepage", content_name: "cta_hero" }],
    ["event", "select_content", { page_slug: "pricing", content_name: "cta_tier_card" }],
    ["event", "select_item", { page_slug: "pricing", content_name: "tier_select" }],
    ["event", "select_content", { page_slug: "homepage", content_name: "faq_expand" }],
  ])
})
