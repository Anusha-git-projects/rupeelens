def parser_for(filename):
    from .generic import parser_for as select_parser
    return select_parser(filename)


def __getattr__(name):
    if name in {'CSVParser', 'XLSXParser', 'PDFParser'}:
        from . import generic
        return getattr(generic, name)
    raise AttributeError(name)
