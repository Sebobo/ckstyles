import { Plugin } from 'ckeditor5-exports';
import InlineStylesCommand from './InlineStylesCommand';

/**
 * FACTORY FUNCTION for the plugin
 * needs the current preset configuration as parameter.
 */
export default (presetIdentifier, presetConfiguration) =>
    class InlineStylesEditing extends Plugin {
        init() {
            const schema = this.editor.model.schema;
            const optionIdentifiers = Object.keys(presetConfiguration.options);
            const modelAttributeKey = `inlineStyles-${presetIdentifier}`;

            schema.extend('$text', { allowAttributes: modelAttributeKey });

            // https://ckeditor.com/docs/ckeditor5/latest/features/remove-format.html
            schema.setAttributeProperties(modelAttributeKey, { isFormatting: true });

            // Model configuration
            const config = {
                model: {
                    key: modelAttributeKey,
                    values: optionIdentifiers,
                },
                view: {},
            };

            // View configuration for upcast/downcast
            optionIdentifiers.forEach((optionIdentifier) => {
                const options = presetConfiguration.options[optionIdentifier];
                const { attribute } = options;
                const classes = options.attributeValue || options.cssClass;

                config.view[optionIdentifier] = {
                    name: 'span',
                    attributes: { [attribute ? attribute : 'class']: classes },
                };
            });

            // Custom downcast converter (model to view)
            optionIdentifiers.forEach((optionIdentifier) => {
                const options = presetConfiguration.options[optionIdentifier];
                const { attribute } = options;
                const classes = options.attributeValue || options.cssClass;

                this.editor.conversion.for('downcast').attributeToElement({
                    model: {
                        key: modelAttributeKey,
                        value: optionIdentifier,
                    },
                    view: {
                        name: 'span',
                        attributes: { [attribute ? attribute : 'class']: classes },
                    },
                });
            });

            // Custom upcast converter (view to model) - handle multiple CSS classes
            // Uses low-level conversion to allow multiple preset converters to process the same span
            this.editor.conversion.for('upcast').add((dispatcher) => {
                dispatcher.on(
                    'element:span',
                    (evt, data, conversionApi) => {
                        const { consumable, writer } = conversionApi;
                        const viewElement = data.viewItem;

                        // Find which option from this preset matches
                        let matchedOption = null;
                        for (const optionIdentifier of optionIdentifiers) {
                            const options = presetConfiguration.options[optionIdentifier];
                            const { attribute } = options;
                            const expectedValue = options.attributeValue || options.cssClass;

                            let matches = false;

                            if (attribute && attribute !== 'class') {
                                // Handle custom attributes
                                const attrValue = viewElement.getAttribute(attribute);
                                if (attrValue === expectedValue) {
                                    matches = true;
                                }
                            } else {
                                // Handle class attributes - check if all expected classes are present
                                const expectedClasses = expectedValue.split(/\s+/);
                                const elementClasses = Array.from(viewElement.getClassNames());

                                matches = expectedClasses.every((expectedClass) =>
                                    elementClasses.includes(expectedClass),
                                );
                            }

                            if (matches) {
                                matchedOption = optionIdentifier;
                                break;
                            }
                        }

                        if (!matchedOption) {
                            return; // No match for this preset
                        }

                        const options = presetConfiguration.options[matchedOption];
                        let modelRange;

                        // Check if children were already converted by another preset's converter
                        if (data.modelRange) {
                            // Reuse existing modelRange - children already converted by another preset
                            modelRange = data.modelRange;

                            // Apply our attribute to the existing modelRange
                            writer.setAttribute(modelAttributeKey, matchedOption, modelRange);

                            // Consume our specific classes
                            if (options.cssClass) {
                                const classes = options.cssClass.split(/\s+/);
                                classes.forEach((className) => {
                                    consumable.consume(viewElement, { classes: className });
                                });
                            }
                        } else {
                            // First preset to process this span - convert children
                            if (!consumable.test(viewElement, { name: true })) {
                                return; // Can't process - element already consumed
                            }

                            // Convert children and get modelRange
                            const result = conversionApi.convertChildren(viewElement, data.modelCursor);
                            modelRange = result.modelRange;

                            if (!modelRange) {
                                return; // No content to apply attribute to
                            }

                            // Apply our attribute to the modelRange
                            writer.setAttribute(modelAttributeKey, matchedOption, modelRange);

                            // Consume our specific classes (not the whole element)
                            if (options.cssClass) {
                                const classes = options.cssClass.split(/\s+/);
                                classes.forEach((className) => {
                                    consumable.consume(viewElement, { classes: className });
                                });
                            }

                            // Update data with the modelRange and cursor for other converters
                            data.modelRange = modelRange;
                            data.modelCursor = result.modelCursor;
                        }
                    },
                    { priority: 'high' },
                );
            });

            this.editor.commands.add(
                `inlineStyles:${presetIdentifier}`,
                new InlineStylesCommand(this.editor, modelAttributeKey),
            );
        }
    };
