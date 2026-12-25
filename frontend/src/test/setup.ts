import { configure } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

// The default of one second is too short on a busy computer.
configure({ asyncUtilTimeout: 5_000 })
