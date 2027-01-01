import { Children, type ReactNode } from 'react'
import {
  PortableText,
  type PortableTextBlock,
  type PortableTextComponents,
} from '@portabletext/react'

type TextRenderer = (value: string) => ReactNode

const createComponents = (renderText: TextRenderer): PortableTextComponents => {
  const mapText = (children: ReactNode) =>
    Children.map(children, (child) =>
      typeof child === 'string' ? renderText(child) : child
    )

  return {
    hardBreak: false,
    block: {
      normal: ({ children }) => (
        <p className="normal-case">{mapText(children)}</p>
      ),
    },
    marks: {
      em: ({ children }) => <em>{mapText(children)}</em>,
      strong: ({ children }) => <strong>{mapText(children)}</strong>,
      link: ({ children, value }) => {
        const external = value?.href?.startsWith('http')
        return (
          <a
            href={value?.href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="underline hover:no-underline"
          >
            {mapText(children)}
          </a>
        )
      },
    },
  }
}

/** Renders Portable Text, passing every plain text value through `renderText` */
export function renderPortableText(
  value: PortableTextBlock[] | null | undefined,
  renderText: TextRenderer = (text) => text
) {
  if (!value?.length) return null
  return <PortableText value={value} components={createComponents(renderText)} />
}
