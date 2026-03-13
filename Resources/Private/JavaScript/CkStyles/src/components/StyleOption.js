/* eslint-disable camelcase, react/jsx-pascal-case */
import React, { PureComponent } from 'react';
import PropTypes from 'prop-types';
import { SelectBox_Option_MultiLineWithThumbnail } from '@neos-project/react-ui-components';

export default class StyleOption extends PureComponent {
    static propTypes = {
        option: PropTypes.shape({
            label: PropTypes.string.isRequired,
            secondaryLabel: PropTypes.string,
            tertiaryLabel: PropTypes.string,
            icon: PropTypes.string,
            group: PropTypes.string,
            preview: PropTypes.string,
        }),
    };

    render() {
        const { option } = this.props;

        return (
            <SelectBox_Option_MultiLineWithThumbnail
                {...this.props}
                label={option.label}
                secondaryLabel={option.secondaryLabel}
                tertiaryLabel={option.tertiaryLabel}
                icon={option.icon}
                className="techdivision-ckstyles__option"
                imageUri={option.preview}
                group={option.group}
            />
        );
    }
}
