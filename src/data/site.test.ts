import { describe, expect, it } from 'vitest'
import { siteHost, siteUrlFrom } from './site'

describe('siteUrlFrom', () => {
  it('takes an http(s) address and leaves out a blank or unusable one', () => {
    expect(siteUrlFrom({ VITE_SITE_URL: ' https://hrc-dublin.netlify.app/ ' })).toBe('https://hrc-dublin.netlify.app/')
    expect(siteUrlFrom({ VITE_SITE_URL: '' })).toBeNull()
    expect(siteUrlFrom({})).toBeNull()
    expect(siteUrlFrom({ VITE_SITE_URL: 'hrc-dublin.netlify.app' })).toBeNull()
    expect(siteUrlFrom({ VITE_SITE_URL: 'javascript:alert(1)' })).toBeNull()
    expect(siteUrlFrom({ VITE_SITE_URL: 'http:example.com' })).toBeNull()
  })

  it('names the host for the caption', () => {
    expect(siteHost('https://hrc-dublin.netlify.app/calendar')).toBe('hrc-dublin.netlify.app')
  })
})
