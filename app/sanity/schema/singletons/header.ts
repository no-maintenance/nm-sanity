import {defineField, defineType} from 'sanity';

const GROUPS = [
  {
    name: 'navigation',
    title: 'Navigation',
    default: true,
  },
  {
    name: 'categories',
    title: 'Collection Categories',
  },
  {
    name: 'announcementBar',
    title: 'Announcement Bar',
  },
  {
    name: 'hero',
    title: 'Home Hero',
  },
  {
    name: 'settings',
    title: 'Settings',
  },
];

export default defineType({
  name: 'header',
  type: 'document',
  __experimental_formPreviewTitle: false,
  groups: GROUPS,
  fields: [
    defineField({
      name: 'announcementBar',
      group: 'announcementBar',
      type: 'internationalizedArrayAnnouncementBar',
    }),
    defineField({
      name: 'announcementBarColorScheme',
      type: 'reference',
      group: 'announcementBar',
      to: [{type: 'colorScheme'}],
    }),
    defineField({
      name: 'autoRotateAnnouncements',
      type: 'boolean',
      group: 'announcementBar',
      initialValue: false,
    }),
    defineField({
      name: 'hero',
      title: 'Home Hero',
      group: 'hero',
      type: 'homeHero',
    }),
    defineField({
      name: 'menu',
      group: 'navigation',
      type: 'internationalizedArrayHeaderNavigation',
    }),
    defineField({
      name: 'collectionCategories',
      title: 'Collection Categories',
      description:
        'The category bar across the top of every collection page, left to right. Add, remove, or drag to reorder. If this list is empty the site falls back to the Shopify "mobile-categories" menu.',
      group: 'categories',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'collectionCategory',
          title: 'Category',
          fields: [
            defineField({
              name: 'label',
              title: 'Label',
              type: 'string',
              description: 'Text shown in the bar, e.g. "Denim".',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'labels',
              title: 'Label in other languages',
              type: 'internationalizedArrayString',
              description:
                'Optional translations of the label. The German, French, Italian, Japanese and Korean sites use these; anything left empty falls back to the label above.',
            }),
            defineField({
              name: 'url',
              title: 'Link',
              type: 'string',
              description:
                'Where it goes, e.g. /collections/denim. A full https:// link also works.',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'textColor',
              title: 'Text color',
              type: 'colorPicker',
              description:
                'Optional. Leave empty for the normal text color; pick a color to highlight this category (e.g. red for a sale).',
            }),
          ],
          preview: {
            select: {title: 'label', subtitle: 'url'},
          },
        },
      ],
    }),
    defineField({
      name: 'colorScheme',
      title: 'Color scheme',
      type: 'reference',
      group: 'settings',
      to: [{type: 'colorScheme'}],
    }),
    defineField({
      name: 'blur',
      title: 'Background blur',
      type: 'boolean',
      group: 'settings',
      initialValue: false,
    }),
    defineField({
      name: 'sticky',
      title: 'Sticky header',
      type: 'string',
      group: 'settings',
      options: {
        list: [
          {title: 'None', value: 'none'},
          {title: 'On scroll up', value: 'onScrollUp'},
          {title: 'Always', value: 'always'},
        ],
      },
      initialValue: 'none',
    }),
    defineField({
      name: 'enableFluidHeader',
      title: 'Enable fluid header',
      description: 'When enabled, the header will be transparent at the top of the page and become solid when scrolling',
      type: 'boolean',
      group: 'settings',
      initialValue: false,
    }),
    defineField({
      name: 'fluidHeaderOnHomePage',
      title: 'Enable fluid header on home page',
      type: 'boolean',
      group: 'settings',
      initialValue: true,
      hidden: ({parent}) => !parent?.enableFluidHeader,
    }),
    defineField({
      name: 'fluidHeaderTextColor',
      title: 'Fluid header text color (when transparent)',
      description: 'Choose the text color to use when the header is transparent',
      type: 'string',
      group: 'settings',
      options: {
        list: [
          {title: 'White', value: 'white'},
          {title: 'Black', value: 'black'},
          {title: 'Current foreground color', value: 'foreground'},
        ],
      },
      initialValue: 'white',
      hidden: ({parent}) => !parent?.enableFluidHeader,
    }),
    defineField({
      name: 'showSearchIcon',
      title: 'Show search icon',
      type: 'boolean',
      group: 'settings',
      initialValue: true,
    }),
    defineField({
      name: 'showCountrySelectorIcon',
      title: 'Show country selector icon',
      type: 'boolean',
      group: 'settings',
      initialValue: true
    }),
    defineField({
      name: 'showSeparatorLine',
      title: 'Show separator line',
      type: 'boolean',
      group: 'settings',
      initialValue: true,
    }),
    defineField({
      name: 'showHamburgerMenuOnDesktop',
      title: 'Show hamburger menu on desktop',
      type: 'boolean',
      group: 'settings',
      initialValue: true,
    }),
    defineField({
      name: 'logoPosition',
      title: 'Logo position',
      type: 'string',
      group: 'settings',
      options: {
        list: [
          {title: 'Left', value: 'left'},
          {title: 'Center', value: 'center'},
          {title: 'Right', value: 'right'},
        ],
      },
      initialValue: 'center',
    }),
    defineField({
      name: 'padding',
      title: 'Header padding',
      type: 'padding',
      group: 'settings',
    }),
    defineField({
      name: 'desktopLogoWidth',
      title: 'Desktop logo width',
      type: 'rangeSlider',
      group: 'settings',
      options: {
        min: 0,
        max: 400,
        suffix: 'px',
      },
      initialValue: 100,
      validation: (Rule) => Rule.min(0).max(400),
    }),
    defineField({
      name: 'navFontSize',
      title: 'Navigation menu font size',
      description: 'Font size for the hamburger menu navigation items',
      type: 'rangeSlider',
      group: 'settings',
      options: {
        min: 16,
        max: 56,
        suffix: 'px',
      },
      initialValue: 36,
      validation: (Rule) => Rule.min(16).max(56),
    }),
  ],
  preview: {
    prepare: () => ({title: 'Header'}),
  },
});
