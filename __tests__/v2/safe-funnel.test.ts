import { analytics } from "@/app/v2/_components/analytics"
import { trackGA4Event } from "@/lib/analytics/events"
import { sanitizeClientEventParams } from "@/lib/analytics/ga4-client"
jest.mock("@/lib/analytics/events",()=>({trackGA4Event:jest.fn()}))
test("public funnel events pass the real filter without arbitrary text",()=>{
  analytics.track({name:"cta_click",page:"homepage",location:"header",label:"private text"})
  analytics.track({name:"tier_select",page:"pricing",tier:"private text"})
  analytics.track({name:"faq_expand",page:"homepage",question:"private text",index:1})
  analytics.track({name:"page_view",page:"homepage"})
  const calls=(trackGA4Event as jest.Mock).mock.calls
  expect(calls.map(c=>c[0])).toEqual(["select_content","select_item","select_content"])
  for(const [name,params] of calls){
    expect(sanitizeClientEventParams(name,params)).toEqual(params)
    expect(JSON.stringify(params)).not.toContain("private")
  }
})
